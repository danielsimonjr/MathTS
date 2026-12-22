/**
 * MATLAB-compatible `Polyshape` class and full 2-D polygon-with-holes API:
 * `polyshape`, `addboundary`, `boundary`, `boundaryshape`, `holes`, `ishole`,
 * `isinterior`, `isInterior`, `issimplified`, `inpolygon`, `nsidedpoly`,
 * `numboundaries`, `numRegions`, `numsides`, `overlaps`, `polybuffer`,
 * `rectint`, `regions`, `rmboundary`, `rmholes`, `rmslivers`, `polyRotate`,
 * `polyScale`, `polySubtract`, `polyUnion`, `polyIntersect`, `polyXor`,
 * `sortboundaries`, `sortregions`, `translate`, and `turningdist`.
 *
 * @packageDocumentation
 */

import { nativeMatrixRows, type NativeMatrixInput } from '../native-matrix-rows.js';
import {
  AlphaShape,
  isAlphaShapeLike,
  toAlphaShape,
  type AlphaShapeLike,
} from '../triangulation/alpha-shape-obj.js';
import { DelaunayTriangulation } from '../triangulation/triangulation.js';
import {
  booleanPolygonOp,
  cleanRing2D,
  pointInRingsStatus,
  ringCentroid,
  ringPerimeter,
  ringSelfIntersects,
  signedRingArea,
  type Ring2D,
} from './polygon-boolean.js';

/** A single boundary loop (outer solid or hole) of a {@link Polyshape}. */
export interface PolyshapeBoundary {
  /** Closed ring vertices `[x, y]` (CCW for solid outer boundaries, CW for holes). */
  readonly vertices: Ring2D;
  /** `true` if this boundary is a hole (negative signed area). */
  readonly isHole: boolean;
  /** Signed area (`> 0` for solid boundary, `< 0` for hole). */
  readonly signedArea: number;
}

/** Options accepted by {@link polyshape} and {@link Polyshape}. */
export interface PolyshapeOptions {
  /** Simplify self-intersections and normalize winding (default `true`). */
  simplify?: boolean;
}

/** Options accepted by {@link nsidedpoly}. */
export interface NsidedpolyOptions {
  /** Center coordinates `[cx, cy]` (default `[0, 0]`). */
  center?: readonly [number, number];
  /** Circumradius (default `1`, mutually exclusive with `sideLength`). */
  radius?: number;
  /** Side length (mutually exclusive with `radius`). */
  sideLength?: number;
}

/** Options accepted by {@link polybuffer}. */
export interface PolybufferOptions {
  /** Corner join style: `'round'` (default), `'miter'`, or `'square'`. */
  jointType?: 'round' | 'miter' | 'square';
  /** Miter limit ratio for `'miter'` joins (default `2`). */
  miterLimit?: number;
  /** Segments per full circle for `'round'` joins (default `32`). */
  arcResolution?: number;
}

/** Options accepted by {@link polyRotate}. */
export interface PolyRotateOptions {
  /** Interpret angle in degrees instead of radians (default `false`). */
  degrees?: boolean;
}

/** Sort criterion for {@link sortboundaries} and {@link sortregions}. */
export type PolyshapeSortCriterion = 'area' | 'centroid' | 'perimeter';

/** Sort direction for {@link sortboundaries} and {@link sortregions}. */
export type PolyshapeSortDirection = 'ascend' | 'descend';

/** Result of {@link inpolygon}. */
export interface InpolygonResult {
  /** `true` for query points inside or on the boundary of the polygon. */
  in: boolean[];
  /** `true` for query points lying on a polygon edge or vertex. */
  on: boolean[];
}

/** Result of {@link boundary} on a {@link Polyshape}. */
export interface PolyshapeBoundaryCoords {
  /** X-coordinates of the closed boundary (`NaN`-separated when returning all boundaries). */
  x: number[];
  /** Y-coordinates of the closed boundary (`NaN`-separated when returning all boundaries). */
  y: number[];
  /** Vertex pairs `[x, y]`. */
  vertices: [number, number][];
}

function splitNaNSeparatedXY(xs: readonly number[], ys: readonly number[]): Ring2D[] {
  if (xs.length !== ys.length) {
    throw new RangeError(
      `polyshape: x and y must have equal length (${xs.length} vs ${ys.length})`
    );
  }
  const rings: Ring2D[] = [];
  let current: Ring2D = [];
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i]!;
    const y = ys[i]!;
    if (Number.isNaN(x) || Number.isNaN(y)) {
      if (current.length >= 3) rings.push(current);
      current = [];
    } else {
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        throw new RangeError('polyshape: coordinates must be finite (or NaN boundary separators)');
      }
      current.push([x, y]);
    }
  }
  if (current.length >= 3) rings.push(current);
  return rings;
}

function splitNaNSeparatedVertices(verts: readonly (readonly number[])[]): Ring2D[] {
  const rings: Ring2D[] = [];
  let current: Ring2D = [];
  for (const p of verts) {
    if (!Array.isArray(p) || p.length !== 2) {
      throw new TypeError('polyshape: every vertex must be a 2-element [x, y] pair');
    }
    const x = p[0]!;
    const y = p[1]!;
    if (Number.isNaN(x) || Number.isNaN(y)) {
      if (current.length >= 3) rings.push(current);
      current = [];
    } else {
      if (
        typeof x !== 'number' ||
        typeof y !== 'number' ||
        !Number.isFinite(x) ||
        !Number.isFinite(y)
      ) {
        throw new RangeError('polyshape: vertex coordinates must be finite numbers');
      }
      current.push([x, y]);
    }
  }
  if (current.length >= 3) rings.push(current);
  return rings;
}

function isRingArrayInput(input: unknown): input is readonly (readonly (readonly number[])[])[] {
  return (
    Array.isArray(input) &&
    input.length > 0 &&
    Array.isArray(input[0]) &&
    input[0].length > 0 &&
    Array.isArray(input[0][0])
  );
}

function isVertexArrayInput(input: unknown): input is readonly (readonly number[])[] {
  return (
    Array.isArray(input) &&
    input.length > 0 &&
    Array.isArray(input[0]) &&
    !Array.isArray(input[0][0])
  );
}

function isNumberArrayInput(input: unknown): input is readonly number[] {
  return Array.isArray(input) && (input.length === 0 || typeof input[0] === 'number');
}

function buildBoundariesFromRings(rings: Ring2D[], dropDegenerate = true): PolyshapeBoundary[] {
  const out: PolyshapeBoundary[] = [];
  for (const r of rings) {
    if (r.length < 3) continue;
    const sa = signedRingArea(r);
    if (dropDegenerate && Math.abs(sa) <= 1e-12) continue;
    out.push({
      vertices: r.map((p) => [p[0], p[1]]),
      isHole: sa < 0,
      signedArea: sa,
    });
  }
  return out;
}

function buildFlatVertices(boundaries: readonly PolyshapeBoundary[]): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < boundaries.length; i++) {
    if (i > 0) out.push([NaN, NaN]);
    for (const v of boundaries[i]!.vertices) out.push([v[0], v[1]]);
  }
  return out;
}

function checkRingsSimplified(boundaries: readonly PolyshapeBoundary[]): boolean {
  for (const b of boundaries) {
    if (Math.abs(b.signedArea) <= 1e-12) return false;
    const cleaned = cleanRing2D(b.vertices);
    if (cleaned.length !== b.vertices.length) return false;
    if (ringSelfIntersects(b.vertices)) return false;
  }
  // Check if any two distinct boundaries intersect each other or have invalid nesting.
  if (boundaries.length > 1) {
    const rings = boundaries.map((b) => b.vertices);
    const simplified = booleanPolygonOp(rings, [], 'union');
    if (simplified.length !== boundaries.length) return false;
    const rawArea = boundaries.reduce((s, b) => s + b.signedArea, 0);
    const simpArea = simplified.reduce((s, r) => s + signedRingArea(r), 0);
    if (Math.abs(rawArea - simpArea) > 1e-9 * Math.max(1, Math.abs(simpArea))) return false;
  }
  return true;
}

/**
 * 2-D polygonal region object supporting multiple disjoint regions and holes,
 * mirroring MATLAB's `polyshape`.
 *
 * Outer solid boundaries are oriented counter-clockwise (positive signed area)
 * and hole boundaries are oriented clockwise (negative signed area).
 *
 * @example
 * const sq = polyshape([[0, 0], [2, 0], [2, 2], [0, 2]]);
 * sq.area(); // 4
 */
export class Polyshape {
  /** Structured boundary rings (CCW outer boundaries, CW holes). */
  public readonly boundaries: readonly PolyshapeBoundary[];
  /** Flat `NaN`-separated vertex list matching MATLAB's `pgon.Vertices`. */
  public readonly vertices: readonly [number, number][];

  private readonly simplifiedFlag: boolean;

  constructor(boundaries: PolyshapeBoundary[], simplified = true) {
    this.boundaries = boundaries;
    this.vertices = buildFlatVertices(boundaries);
    this.simplifiedFlag = simplified;
  }

  /** Creates a {@link Polyshape} directly from cleaned rings (outer CCW, holes CW). */
  public static fromRings(rings: readonly Ring2D[], simplify = true): Polyshape {
    if (rings.length === 0) return new Polyshape([], true);
    if (simplify) {
      // Ensure single-ring CW input is treated as a solid region when no enclosing outer exists.
      const normalized = rings.map((r) => cleanRing2D(r)).filter((r) => r.length >= 3);
      if (normalized.length === 1) {
        const single = normalized[0]!;
        if (signedRingArea(single) < 0) single.reverse();
        const resolved = ringSelfIntersects(single)
          ? booleanPolygonOp([single], [], 'union')
          : [single];
        return new Polyshape(buildBoundariesFromRings(resolved), true);
      }
      const resolved = booleanPolygonOp(
        rings.filter((r) => r.length >= 3),
        [],
        'union'
      );
      return new Polyshape(buildBoundariesFromRings(resolved), true);
    }
    const rawBounds = buildBoundariesFromRings(
      rings.map((r) => r.map((p) => [p[0], p[1]])),
      false
    );
    const isSimp = checkRingsSimplified(rawBounds);
    return new Polyshape(rawBounds, isSimp);
  }

  /** Number of solid outer boundaries (regions). */
  public get numRegions(): number {
    let count = 0;
    for (const b of this.boundaries) if (!b.isHole) count += 1;
    return count;
  }

  /** Number of hole boundaries. */
  public get numHoles(): number {
    let count = 0;
    for (const b of this.boundaries) if (b.isHole) count += 1;
    return count;
  }

  /** Total number of boundaries (outer + holes). */
  public numboundaries(): number {
    return this.boundaries.length;
  }

  /** Total number of edges across all boundaries, or edges of boundary `id`. */
  public numsides(id?: number): number {
    if (id !== undefined) {
      const b = this.boundaries[id];
      if (!b) throw new RangeError(`numsides: boundary index ${id} out of range`);
      return b.vertices.length;
    }
    let total = 0;
    for (const b of this.boundaries) total += b.vertices.length;
    return total;
  }

  /** Total enclosed area (sum of outer areas minus hole areas). */
  public area(): number {
    let sum = 0;
    for (const b of this.boundaries) sum += b.signedArea;
    return Math.max(0, sum);
  }

  /** Total perimeter across all boundaries (outer + holes). */
  public perimeter(): number {
    let sum = 0;
    for (const b of this.boundaries) sum += ringPerimeter(b.vertices);
    return sum;
  }

  /** Area-weighted centroid `[cx, cy]` of the polyshape. */
  public centroid(): [number, number] {
    let totalArea = 0;
    let cx = 0;
    let cy = 0;
    for (const b of this.boundaries) {
      const [bx, by] = ringCentroid(b.vertices);
      totalArea += b.signedArea;
      cx += bx * b.signedArea;
      cy += by * b.signedArea;
    }
    if (Math.abs(totalArea) <= 1e-12) return [NaN, NaN];
    return [cx / totalArea, cy / totalArea];
  }

  /** Axis-aligned bounding box `{ xlim: [minX, maxX], ylim: [minY, maxY] }`. */
  public boundingbox(): { xlim: [number, number]; ylim: [number, number] } {
    if (this.boundaries.length === 0) {
      return { xlim: [NaN, NaN], ylim: [NaN, NaN] };
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const b of this.boundaries) {
      for (const [x, y] of b.vertices) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    return { xlim: [minX, maxX], ylim: [minY, maxY] };
  }

  /** Returns `true` when this polyshape is simplified (no self-intersections or redundancies). */
  public issimplified(): boolean {
    return this.simplifiedFlag;
  }

  /** Boolean union `this ∪ other`. */
  public union(other: Polyshape): Polyshape {
    return polyUnion(this, other);
  }

  /** Boolean intersection `this ∩ other`. */
  public intersect(other: Polyshape): Polyshape {
    return polyIntersect(this, other);
  }

  /** Boolean difference `this \ other`. */
  public subtract(other: Polyshape): Polyshape {
    return polySubtract(this, other);
  }

  /** Boolean symmetric difference `this ⊕ other`. */
  public xor(other: Polyshape): Polyshape {
    return polyXor(this, other);
  }

  /** Translates this polyshape by `[dx, dy]`. */
  public translate(dxOrVec: number | readonly [number, number], dy?: number): Polyshape {
    return translate(this, dxOrVec, dy);
  }

  /** Scales this polyshape by factor `s` or `[sx, sy]` about `refPoint` (default `[0, 0]`). */
  public scale(
    factor: number | readonly [number, number],
    refPoint: readonly [number, number] = [0, 0]
  ): Polyshape {
    return polyScale(this, factor, refPoint);
  }

  /** Rotates this polyshape by `theta` radians (or degrees with `{ degrees: true }`) about `refPoint`. */
  public rotate(
    theta: number,
    refPoint: readonly [number, number] = [0, 0],
    options: PolyRotateOptions = {}
  ): Polyshape {
    return polyRotate(this, theta, refPoint, options);
  }

  /** Adds a boundary ring to this polyshape. */
  public addboundary(
    xOrVerts: readonly number[] | readonly (readonly number[])[],
    y?: readonly number[],
    options: PolyshapeOptions = {}
  ): Polyshape {
    return addboundary(this, xOrVerts, y, options);
  }

  /** Removes boundary `id` (or array of boundary IDs). */
  public rmboundary(ids: number | readonly number[]): Polyshape {
    return rmboundary(this, ids);
  }

  /** Removes all holes from this polyshape. */
  public rmholes(): Polyshape {
    return rmholes(this);
  }

  /** Tests whether query point(s) lie inside or on the boundary of this polyshape. */
  public isinterior(
    xOrPoints: readonly number[] | readonly (readonly number[])[],
    y?: readonly number[]
  ): boolean[] {
    return isinterior(this, xOrPoints, y);
  }

  /** Splits this polyshape into individual single-region polyshapes. */
  public regions(): Polyshape[] {
    return regions(this);
  }

  /** Extracts all holes as solid polyshapes. */
  public holes(): Polyshape[] {
    return holes(this);
  }

  /** Tests whether this polyshape overlaps `other` (positive intersection area). */
  public overlaps(other: Polyshape): boolean {
    return overlaps(this, other);
  }
}

function isReadonlyArray(v: unknown): v is readonly unknown[] {
  return Array.isArray(v);
}

function isPolyshapeOptions(val: unknown): val is PolyshapeOptions {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

/**
 * Constructs a 2-D {@link Polyshape} (MATLAB `polyshape` parity).
 *
 * Accepts:
 * - `polyshape()` (empty)
 * - `polyshape(x, y, options?)` with optional `NaN` boundary separators
 * - `polyshape(vertices, options?)` (`N x 2` coordinate array with optional `[NaN, NaN]` separators)
 * - `polyshape(rings, options?)` (array of boundary rings)
 */
export function polyshape(
  xOrVerts?:
    | readonly number[]
    | readonly (readonly number[])[]
    | readonly (readonly (readonly number[])[])[],
  yOrOptions?: readonly number[] | PolyshapeOptions,
  options?: PolyshapeOptions
): Polyshape {
  if (xOrVerts === undefined) return new Polyshape([], true);
  if (!isReadonlyArray(xOrVerts)) {
    throw new TypeError('polyshape: expected coordinate arrays or vertex list');
  }
  if (xOrVerts.length === 0) {
    return new Polyshape([], true);
  }

  let rings: Ring2D[];
  const opts: PolyshapeOptions = isPolyshapeOptions(yOrOptions) ? yOrOptions : (options ?? {});

  if (isRingArrayInput(xOrVerts)) {
    rings = xOrVerts.map((r: readonly (readonly number[])[]) =>
      r.map((p: readonly number[]): [number, number] => {
        if (
          !Array.isArray(p) ||
          p.length !== 2 ||
          !Number.isFinite(p[0]!) ||
          !Number.isFinite(p[1]!)
        ) {
          throw new RangeError('polyshape: ring vertices must be finite [x, y] pairs');
        }
        return [p[0]!, p[1]!];
      })
    );
  } else if (isVertexArrayInput(xOrVerts)) {
    rings = splitNaNSeparatedVertices(xOrVerts);
  } else if (isNumberArrayInput(xOrVerts)) {
    if (!isNumberArrayInput(yOrOptions)) {
      throw new TypeError('polyshape: when passing x array, a matching y array is required');
    }
    rings = splitNaNSeparatedXY(xOrVerts, yOrOptions);
  } else {
    throw new TypeError('polyshape: unsupported coordinate input');
  }

  return Polyshape.fromRings(rings, opts.simplify ?? true);
}

/** Regular `n`-sided {@link Polyshape} (MATLAB `nsidedpoly` parity). */
export function nsidedpoly(n: number, options: NsidedpolyOptions = {}): Polyshape {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 3) {
    throw new RangeError(`nsidedpoly: n must be an integer >= 3 (got ${String(n)})`);
  }
  const center = options.center ?? [0, 0];
  if (
    !Array.isArray(center) ||
    center.length !== 2 ||
    !Number.isFinite(center[0]) ||
    !Number.isFinite(center[1])
  ) {
    throw new RangeError('nsidedpoly: center must be a finite [cx, cy] pair');
  }
  let radius: number;
  if (options.sideLength !== undefined && options.radius !== undefined) {
    throw new RangeError('nsidedpoly: specify either radius or sideLength, not both');
  }
  if (options.sideLength !== undefined) {
    if (
      typeof options.sideLength !== 'number' ||
      !Number.isFinite(options.sideLength) ||
      options.sideLength <= 0
    ) {
      throw new RangeError('nsidedpoly: sideLength must be finite and positive');
    }
    radius = options.sideLength / (2 * Math.sin(Math.PI / n));
  } else {
    radius = options.radius ?? 1;
    if (typeof radius !== 'number' || !Number.isFinite(radius) || radius <= 0) {
      throw new RangeError('nsidedpoly: radius must be finite and positive');
    }
  }
  const ring: Ring2D = [];
  // MATLAB nsidedpoly places vertices symmetrically so bottom edge is horizontal.
  const startAngle = -Math.PI / 2 - Math.PI / n;
  for (let k = 0; k < n; k++) {
    const theta = startAngle + (2 * Math.PI * k) / n;
    ring.push([center[0] + radius * Math.cos(theta), center[1] + radius * Math.sin(theta)]);
  }
  return Polyshape.fromRings([ring], true);
}

/** Adds one or more boundary loops to a {@link Polyshape} (MATLAB `addboundary` parity). */
export function addboundary(
  ps: Polyshape,
  xOrVerts: readonly number[] | readonly (readonly number[])[],
  y?: readonly number[],
  options: PolyshapeOptions = {}
): Polyshape {
  if (!(ps instanceof Polyshape)) {
    throw new TypeError('addboundary: first argument must be a Polyshape');
  }
  let added: Ring2D[];
  if (y !== undefined) {
    if (!isNumberArrayInput(xOrVerts) || !isNumberArrayInput(y)) {
      throw new TypeError('addboundary: x and y must be numeric arrays');
    }
    added = splitNaNSeparatedXY(xOrVerts, y);
  } else if (isVertexArrayInput(xOrVerts)) {
    added = splitNaNSeparatedVertices(xOrVerts);
  } else {
    throw new TypeError('addboundary: expected (ps, vertices) or (ps, x, y)');
  }
  const allRings: Ring2D[] = [
    ...ps.boundaries.map((b) => b.vertices.map((p): [number, number] => [p[0], p[1]])),
    ...added,
  ];
  return Polyshape.fromRings(allRings, options.simplify ?? true);
}

/**
 * Extracts boundary coordinates of a {@link Polyshape}, OR computes the compact
 * shrink-wrapped boundary vertex indices of a 2-D point cloud (MATLAB `boundary` parity).
 *
 * - `boundary(ps, id?)`: returns `{ x, y, vertices }` for boundary `id` (or all boundaries).
 * - `boundary(points, shrinkFactor?)`: returns ordered closed boundary vertex indices
 *   around `points` (`shrinkFactor in [0, 1]`, default `0.5`; `0` gives convex hull).
 */
export function boundary(ps: Polyshape, id?: number): PolyshapeBoundaryCoords;
export function boundary(points: NativeMatrixInput<number[][]>, shrinkFactor?: number): number[];
export function boundary(
  psOrPoints: Polyshape | NativeMatrixInput<number[][]>,
  idOrShrink?: number
): PolyshapeBoundaryCoords | number[] {
  if (psOrPoints instanceof Polyshape) {
    if (idOrShrink !== undefined) {
      const b = psOrPoints.boundaries[idOrShrink];
      if (!b) throw new RangeError(`boundary: boundary index ${idOrShrink} out of range`);
      const verts: [number, number][] = b.vertices.map((p) => [p[0], p[1]]);
      return {
        x: verts.map((p) => p[0]),
        y: verts.map((p) => p[1]),
        vertices: verts,
      };
    }
    const verts: [number, number][] = psOrPoints.vertices.map((p) => [p[0], p[1]]);
    return {
      x: verts.map((p) => p[0]),
      y: verts.map((p) => p[1]),
      vertices: verts,
    };
  }

  // Point-cloud shrink boundary (MATLAB boundary(P, s)).
  const pts = nativeMatrixRows(psOrPoints);
  if (!Array.isArray(pts) || pts.length < 3 || pts[0]?.length !== 2) {
    throw new TypeError('boundary: expected a Polyshape or 2-D point array with at least 3 points');
  }
  const shrink = idOrShrink ?? 0.5;
  if (typeof shrink !== 'number' || !Number.isFinite(shrink) || shrink < 0 || shrink > 1) {
    throw new RangeError('boundary: shrinkFactor must lie in [0, 1]');
  }
  const base = new AlphaShape(pts, Infinity);
  const spec = base.alphaSpectrum().filter((r) => Number.isFinite(r));
  const critOne = base.criticalAlpha('one-region');
  const maxR = spec[0] ?? Infinity;
  // Interpolate alpha radius between Infinity/maxR (shrink=0 => convex hull) and critOne (shrink=1).
  const targetR = shrink === 0 ? Infinity : critOne + (1 - shrink) * Math.max(0, maxR - critOne);
  const shp = new AlphaShape(pts, targetR);
  const edgeList = shp.boundaryFacets();
  if (edgeList.length === 0) return [];

  // Chain boundary edges into the largest closed outer loop.
  const adj = new Map<number, number[]>();
  for (const [u, v] of edgeList) {
    if (!adj.has(u!)) adj.set(u!, []);
    if (!adj.has(v!)) adj.set(v!, []);
    adj.get(u!)!.push(v!);
    adj.get(v!)!.push(u!);
  }
  const visitedEdge = new Set<string>();
  let bestLoop: number[] = [];
  let bestArea = -1;
  for (const [u0] of edgeList) {
    const start = u0!;
    const nbs = adj.get(start) ?? [];
    for (const next0 of nbs) {
      const ek0 = `${Math.min(start, next0)},${Math.max(start, next0)}`;
      if (visitedEdge.has(ek0)) continue;
      const chain: number[] = [start];
      let prev = start;
      let cur = next0;
      visitedEdge.add(ek0);
      while (cur !== start) {
        chain.push(cur);
        const curNbs = adj.get(cur) ?? [];
        const nxt = curNbs.find(
          (w) => w !== prev && !visitedEdge.has(`${Math.min(cur, w)},${Math.max(cur, w)}`)
        );
        if (nxt === undefined) break;
        visitedEdge.add(`${Math.min(cur, nxt)},${Math.max(cur, nxt)}`);
        prev = cur;
        cur = nxt;
      }
      if (chain.length >= 3) {
        const a = Math.abs(signedRingArea(chain.map((idx) => pts[idx]!)));
        if (a > bestArea) {
          bestArea = a;
          bestLoop = chain;
        }
      }
    }
  }
  return bestLoop.length > 0 ? [...bestLoop, bestLoop[0]!] : [];
}

/** Extracts boundary `id` of a {@link Polyshape} as a standalone solid {@link Polyshape}. */
export function boundaryshape(ps: Polyshape, id: number): Polyshape {
  if (!(ps instanceof Polyshape)) {
    throw new TypeError('boundaryshape: first argument must be a Polyshape');
  }
  const b = ps.boundaries[id];
  if (!b) throw new RangeError(`boundaryshape: boundary index ${id} out of range`);
  const ring: Ring2D = b.vertices.map((p) => [p[0], p[1]]);
  if (signedRingArea(ring) < 0) ring.reverse();
  return Polyshape.fromRings([ring], true);
}

/** Extracts all holes of a {@link Polyshape} as an array of solid {@link Polyshape} objects. */
export function holes(ps: Polyshape): Polyshape[] {
  if (!(ps instanceof Polyshape)) {
    throw new TypeError('holes: expected a Polyshape instance');
  }
  return ps.boundaries
    .filter((b) => b.isHole)
    .map((b) => {
      const ring: Ring2D = b.vertices
        .slice()
        .reverse()
        .map((p) => [p[0], p[1]]);
      return Polyshape.fromRings([ring], true);
    });
}

/** Returns whether boundary `id` (or every boundary) of a {@link Polyshape} is a hole. */
export function ishole(ps: Polyshape): boolean[];
export function ishole(ps: Polyshape, id: number): boolean;
export function ishole(ps: Polyshape, id?: number): boolean | boolean[] {
  if (!(ps instanceof Polyshape)) {
    throw new TypeError('ishole: expected a Polyshape instance');
  }
  if (id !== undefined) {
    const b = ps.boundaries[id];
    if (!b) throw new RangeError(`ishole: boundary index ${id} out of range`);
    return b.isHole;
  }
  return ps.boundaries.map((b) => b.isHole);
}

/** Returns `true` if a {@link Polyshape} is simplified (clean, non-self-intersecting). */
export function issimplified(ps: Polyshape): boolean {
  if (!(ps instanceof Polyshape)) {
    throw new TypeError('issimplified: expected a Polyshape instance');
  }
  return ps.issimplified();
}

/** Total number of boundaries (outer + holes) in a {@link Polyshape}. */
export function numboundaries(ps: Polyshape): number {
  if (!(ps instanceof Polyshape)) {
    throw new TypeError('numboundaries: expected a Polyshape instance');
  }
  return ps.numboundaries();
}

/** Number of disconnected solid regions in a {@link Polyshape} or {@link AlphaShape}. */
export function numRegions(shape: Polyshape | AlphaShape | AlphaShapeLike): number {
  if (shape instanceof Polyshape) return shape.numRegions;
  if (isAlphaShapeLike(shape)) return toAlphaShape(shape, 'numRegions').numRegions();
  throw new TypeError('numRegions: expected a Polyshape or AlphaShape instance');
}

/** Total number of sides (edges) in a {@link Polyshape}, or in boundary `id`. */
export function numsides(ps: Polyshape, id?: number): number {
  if (!(ps instanceof Polyshape)) {
    throw new TypeError('numsides: expected a Polyshape instance');
  }
  return ps.numsides(id);
}

/** Removes boundary `id` (or array of IDs) from a {@link Polyshape}. */
export function rmboundary(ps: Polyshape, ids: number | readonly number[]): Polyshape {
  if (!(ps instanceof Polyshape)) {
    throw new TypeError('rmboundary: first argument must be a Polyshape');
  }
  const removeSet = new Set<number>(typeof ids === 'number' ? [ids] : ids);
  for (const id of removeSet) {
    if (!Number.isInteger(id) || id < 0 || id >= ps.boundaries.length) {
      throw new RangeError(`rmboundary: boundary index ${id} out of range`);
    }
  }
  const kept = ps.boundaries
    .filter((_, idx) => !removeSet.has(idx))
    .map((b) => b.vertices.map((p): [number, number] => [p[0], p[1]]));
  return Polyshape.fromRings(kept, true);
}

/** Removes all holes from a {@link Polyshape}. */
export function rmholes(ps: Polyshape): Polyshape {
  if (!(ps instanceof Polyshape)) {
    throw new TypeError('rmholes: expected a Polyshape instance');
  }
  const outers = ps.boundaries
    .filter((b) => !b.isHole)
    .map((b) => b.vertices.map((p): [number, number] => [p[0], p[1]]));
  return Polyshape.fromRings(outers, true);
}

/**
 * Removes thin sliver regions or boundaries whose effective thickness
 * `2 * |area| / perimeter` or absolute area falls below `tol` (MATLAB `rmslivers` parity).
 */
export function rmslivers(ps: Polyshape, tol: number): Polyshape {
  if (!(ps instanceof Polyshape)) {
    throw new TypeError('rmslivers: first argument must be a Polyshape');
  }
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    throw new RangeError('rmslivers: tol must be a finite non-negative number');
  }
  const kept: Ring2D[] = [];
  for (const b of ps.boundaries) {
    const absA = Math.abs(b.signedArea);
    const perim = ringPerimeter(b.vertices);
    const thickness = perim > 0 ? (2 * absA) / perim : 0;
    if (thickness >= tol && absA >= tol * tol * 0.25) {
      kept.push(b.vertices.map((p) => [p[0], p[1]]));
    }
  }
  return Polyshape.fromRings(kept, true);
}

/** Splits a {@link Polyshape} into an array of single-region {@link Polyshape}s. */
export function regions(ps: Polyshape): Polyshape[] {
  if (!(ps instanceof Polyshape)) {
    throw new TypeError('regions: expected a Polyshape instance');
  }
  const outers = ps.boundaries.filter((b) => !b.isHole);
  const holeList = ps.boundaries.filter((b) => b.isHole);
  const groups: Ring2D[][] = outers.map((o) => [o.vertices.map((p) => [p[0], p[1]])]);

  // Assign each hole to the smallest-area outer boundary enclosing its interior point.
  for (const h of holeList) {
    const [hx, hy] = h.vertices[0]!;
    let bestParent = -1;
    let bestArea = Infinity;
    for (let i = 0; i < outers.length; i++) {
      const o = outers[i]!;
      if (o.signedArea < bestArea && pointInRingsStatus(hx, hy, [o.vertices]).inPolygon) {
        bestArea = o.signedArea;
        bestParent = i;
      }
    }
    if (bestParent >= 0) {
      groups[bestParent]!.push(h.vertices.map((p) => [p[0], p[1]]));
    }
  }
  return groups.map((g) => new Polyshape(buildBoundariesFromRings(g), ps.issimplified()));
}

function boundarySortMetric(b: PolyshapeBoundary, criterion: PolyshapeSortCriterion): number {
  switch (criterion) {
    case 'area':
      return Math.abs(b.signedArea);
    case 'perimeter':
      return ringPerimeter(b.vertices);
    case 'centroid': {
      const [cx, cy] = ringCentroid(b.vertices);
      return Math.hypot(cx, cy);
    }
    default:
      throw new RangeError(`sortboundaries: unknown criterion "${String(criterion)}"`);
  }
}

/** Sorts the boundaries of a {@link Polyshape} by `'area'`, `'centroid'`, or `'perimeter'`. */
export function sortboundaries(
  ps: Polyshape,
  criterion: PolyshapeSortCriterion = 'area',
  direction: PolyshapeSortDirection = 'ascend'
): Polyshape {
  if (!(ps instanceof Polyshape)) {
    throw new TypeError('sortboundaries: first argument must be a Polyshape');
  }
  if (direction !== 'ascend' && direction !== 'descend') {
    throw new RangeError(`sortboundaries: direction must be 'ascend' or 'descend'`);
  }
  const sign = direction === 'ascend' ? 1 : -1;
  const sorted = ps.boundaries
    .slice()
    .sort((a, b) => sign * (boundarySortMetric(a, criterion) - boundarySortMetric(b, criterion)));
  return new Polyshape(sorted, ps.issimplified());
}

/** Sorts the regions of a {@link Polyshape} by `'area'`, `'centroid'`, or `'perimeter'`. */
export function sortregions(
  ps: Polyshape,
  criterion: PolyshapeSortCriterion = 'area',
  direction: PolyshapeSortDirection = 'ascend'
): Polyshape {
  if (!(ps instanceof Polyshape)) {
    throw new TypeError('sortregions: first argument must be a Polyshape');
  }
  if (direction !== 'ascend' && direction !== 'descend') {
    throw new RangeError(`sortregions: direction must be 'ascend' or 'descend'`);
  }
  const regs = regions(ps);
  const metric = (r: Polyshape): number => {
    switch (criterion) {
      case 'area':
        return r.area();
      case 'perimeter':
        return r.perimeter();
      case 'centroid': {
        const [cx, cy] = r.centroid();
        return Math.hypot(cx, cy);
      }
      default:
        throw new RangeError(`sortregions: unknown criterion "${String(criterion)}"`);
    }
  };
  const sign = direction === 'ascend' ? 1 : -1;
  regs.sort((a, b) => sign * (metric(a) - metric(b)));
  const combined: PolyshapeBoundary[] = [];
  for (const r of regs) combined.push(...r.boundaries);
  return new Polyshape(combined, ps.issimplified());
}

/** Boolean union of two {@link Polyshape}s. */
export function polyUnion(a: Polyshape, b: Polyshape): Polyshape {
  if (!(a instanceof Polyshape) || !(b instanceof Polyshape)) {
    throw new TypeError('polyUnion: expected two Polyshape instances');
  }
  const rings = booleanPolygonOp(
    a.boundaries.map((x) => x.vertices),
    b.boundaries.map((x) => x.vertices),
    'union'
  );
  return new Polyshape(buildBoundariesFromRings(rings), true);
}

/** Boolean intersection of two {@link Polyshape}s. */
export function polyIntersect(a: Polyshape, b: Polyshape): Polyshape {
  if (!(a instanceof Polyshape) || !(b instanceof Polyshape)) {
    throw new TypeError('polyIntersect: expected two Polyshape instances');
  }
  const rings = booleanPolygonOp(
    a.boundaries.map((x) => x.vertices),
    b.boundaries.map((x) => x.vertices),
    'intersect'
  );
  return new Polyshape(buildBoundariesFromRings(rings), true);
}

/**
 * Boolean difference `a \ b` of two {@link Polyshape}s (MATLAB `subtract` for
 * polyshapes; named `polySubtract` to avoid colliding with arithmetic `subtract`).
 */
export function polySubtract(a: Polyshape, b: Polyshape): Polyshape {
  if (!(a instanceof Polyshape) || !(b instanceof Polyshape)) {
    throw new TypeError('polySubtract: expected two Polyshape instances');
  }
  const rings = booleanPolygonOp(
    a.boundaries.map((x) => x.vertices),
    b.boundaries.map((x) => x.vertices),
    'subtract'
  );
  return new Polyshape(buildBoundariesFromRings(rings), true);
}

/** Boolean symmetric difference `a ⊕ b` of two {@link Polyshape}s. */
export function polyXor(a: Polyshape, b: Polyshape): Polyshape {
  if (!(a instanceof Polyshape) || !(b instanceof Polyshape)) {
    throw new TypeError('polyXor: expected two Polyshape instances');
  }
  const rings = booleanPolygonOp(
    a.boundaries.map((x) => x.vertices),
    b.boundaries.map((x) => x.vertices),
    'xor'
  );
  return new Polyshape(buildBoundariesFromRings(rings), true);
}

/**
 * Tests whether two {@link Polyshape}s have overlapping interiors, or computes
 * the symmetric pairwise overlap boolean matrix for an array of {@link Polyshape}s.
 */
export function overlaps(a: Polyshape, b: Polyshape): boolean;
export function overlaps(shapes: readonly Polyshape[]): boolean[][];
export function overlaps(
  aOrArr: Polyshape | readonly Polyshape[],
  b?: Polyshape
): boolean | boolean[][] {
  if (Array.isArray(aOrArr)) {
    const m = aOrArr.length;
    const mat: boolean[][] = Array.from({ length: m }, () => new Array<boolean>(m).fill(false));
    for (let i = 0; i < m; i++) {
      const si = aOrArr[i];
      if (!(si instanceof Polyshape)) {
        throw new TypeError('overlaps: array elements must be Polyshape instances');
      }
      mat[i]![i] = si.area() > 1e-12;
      for (let j = i + 1; j < m; j++) {
        const sj = aOrArr[j];
        if (!(sj instanceof Polyshape)) {
          throw new TypeError('overlaps: array elements must be Polyshape instances');
        }
        const ov = overlapsPair(si, sj);
        mat[i]![j] = ov;
        mat[j]![i] = ov;
      }
    }
    return mat;
  }
  if (!(aOrArr instanceof Polyshape) || !(b instanceof Polyshape)) {
    throw new TypeError('overlaps: expected two Polyshape instances or an array of Polyshapes');
  }
  return overlapsPair(aOrArr, b);
}

function overlapsPair(a: Polyshape, b: Polyshape): boolean {
  if (a.boundaries.length === 0 || b.boundaries.length === 0) return false;
  const bbA = a.boundingbox();
  const bbB = b.boundingbox();
  if (
    bbA.xlim[1] < bbB.xlim[0] - 1e-12 ||
    bbB.xlim[1] < bbA.xlim[0] - 1e-12 ||
    bbA.ylim[1] < bbB.ylim[0] - 1e-12 ||
    bbB.ylim[1] < bbA.ylim[0] - 1e-12
  ) {
    return false;
  }
  return polyIntersect(a, b).area() > 1e-12;
}

/** Translates a {@link Polyshape} by `(dx, dy)` or `[dx, dy]` (MATLAB `translate` parity). */
export function translate(
  ps: Polyshape,
  dxOrVec: number | readonly [number, number],
  dy?: number
): Polyshape {
  if (!(ps instanceof Polyshape)) {
    throw new TypeError('translate: first argument must be a Polyshape');
  }
  let dx: number;
  let dyVal: number;
  if (Array.isArray(dxOrVec)) {
    if (dxOrVec.length !== 2) throw new RangeError('translate: offset vector must have length 2');
    dx = dxOrVec[0]!;
    dyVal = dxOrVec[1]!;
  } else if (typeof dxOrVec === 'number' && typeof dy === 'number') {
    dx = dxOrVec;
    dyVal = dy;
  } else {
    throw new TypeError('translate: expected (ps, [dx, dy]) or (ps, dx, dy)');
  }
  if (!Number.isFinite(dx) || !Number.isFinite(dyVal)) {
    throw new RangeError('translate: offsets must be finite numbers');
  }
  const shifted = ps.boundaries.map((b) => ({
    vertices: b.vertices.map((p): [number, number] => [p[0] + dx, p[1] + dyVal]),
    isHole: b.isHole,
    signedArea: b.signedArea,
  }));
  return new Polyshape(shifted, ps.issimplified());
}

/**
 * Scales a {@link Polyshape} by scalar `s` or `[sx, sy]` about `refPoint`
 * (MATLAB `scale` for polyshape; named `polyScale` to avoid colliding with QMC `scale`).
 */
export function polyScale(
  ps: Polyshape,
  factor: number | readonly [number, number],
  refPoint: readonly [number, number] = [0, 0]
): Polyshape {
  if (!(ps instanceof Polyshape)) {
    throw new TypeError('polyScale: first argument must be a Polyshape');
  }
  let sx: number;
  let sy: number;
  if (typeof factor === 'number') {
    sx = factor;
    sy = factor;
  } else if (Array.isArray(factor) && factor.length === 2) {
    sx = factor[0]!;
    sy = factor[1]!;
  } else {
    throw new TypeError('polyScale: factor must be a number or [sx, sy] pair');
  }
  if (!Number.isFinite(sx) || !Number.isFinite(sy) || sx === 0 || sy === 0) {
    throw new RangeError('polyScale: scale factors must be finite and non-zero');
  }
  const [rx, ry] = refPoint;
  if (!Number.isFinite(rx) || !Number.isFinite(ry)) {
    throw new RangeError('polyScale: refPoint must be finite');
  }
  const flip = sx * sy < 0;
  const scaled = ps.boundaries.map((b) => {
    const verts: Ring2D = b.vertices.map(([x, y]) => [rx + sx * (x - rx), ry + sy * (y - ry)]);
    if (flip) verts.reverse();
    return {
      vertices: verts,
      isHole: b.isHole,
      signedArea: signedRingArea(verts),
    };
  });
  return new Polyshape(scaled, ps.issimplified());
}

/**
 * Rotates a {@link Polyshape} counter-clockwise by `theta` radians (or degrees
 * when `{ degrees: true }`) about `refPoint` (MATLAB `rotate` for polyshape;
 * named `polyRotate` to avoid colliding with mathjs `rotate`).
 */
export function polyRotate(
  ps: Polyshape,
  theta: number,
  refPoint: readonly [number, number] = [0, 0],
  options: PolyRotateOptions = {}
): Polyshape {
  if (!(ps instanceof Polyshape)) {
    throw new TypeError('polyRotate: first argument must be a Polyshape');
  }
  if (typeof theta !== 'number' || !Number.isFinite(theta)) {
    throw new RangeError('polyRotate: angle must be finite');
  }
  const [rx, ry] = refPoint;
  if (!Number.isFinite(rx) || !Number.isFinite(ry)) {
    throw new RangeError('polyRotate: refPoint must be finite');
  }
  const rad = options.degrees ? (theta * Math.PI) / 180 : theta;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const rotated = ps.boundaries.map((b) => {
    const verts: Ring2D = b.vertices.map(([x, y]) => {
      const dx = x - rx;
      const dy = y - ry;
      return [rx + c * dx - s * dy, ry + s * dx + c * dy];
    });
    return {
      vertices: verts,
      isHole: b.isHole,
      signedArea: b.signedArea,
    };
  });
  return new Polyshape(rotated, ps.issimplified());
}

/**
 * Tests whether query points lie inside or on the boundary of a polygon
 * (MATLAB `[in, on] = inpolygon(xq, yq, xv, yv)` parity).
 *
 * Accepts either:
 * - `inpolygon(xq, yq, xv, yv)` (coordinate vectors with optional `NaN` ring separators)
 * - `inpolygon(queryPoints, polygonVertices)` (`M x 2` query array and `N x 2` polygon array)
 *
 * @returns `{ in: boolean[], on: boolean[] }`.
 */
export function inpolygon(
  xq: number | readonly number[],
  yq: number | readonly number[],
  xv: readonly number[],
  yv: readonly number[]
): InpolygonResult;
export function inpolygon(
  queryPoints: readonly number[] | readonly (readonly number[])[],
  polygonVertices: NativeMatrixInput<number[][]>
): InpolygonResult;
export function inpolygon(
  a: number | readonly number[] | readonly (readonly number[])[],
  b: number | readonly number[] | NativeMatrixInput<number[][]>,
  c?: readonly number[],
  d?: readonly number[]
): InpolygonResult {
  let queries: [number, number][];
  let rings: Ring2D[];

  if (c !== undefined && d !== undefined) {
    const xqArr = typeof a === 'number' ? [a] : isNumberArrayInput(a) ? a : null;
    const yqArr = typeof b === 'number' ? [b] : isNumberArrayInput(b) ? b : null;
    if (xqArr === null || yqArr === null || xqArr.length !== yqArr.length) {
      throw new TypeError('inpolygon: xq and yq must be numbers or equal-length numeric arrays');
    }
    if (!isNumberArrayInput(c) || !isNumberArrayInput(d)) {
      throw new TypeError('inpolygon: xv and yv must be numeric arrays');
    }
    queries = xqArr.map((x, i) => [x, yqArr[i]!]);
    rings = splitNaNSeparatedXY(c, d);
  } else {
    if (!isReadonlyArray(a)) {
      throw new TypeError('inpolygon: queryPoints must be a point [x, y] or array of 2-D points');
    }
    if (isVertexArrayInput(a)) {
      queries = a.map((p) => {
        if (p.length !== 2) throw new RangeError('inpolygon: every query point must have length 2');
        return [p[0]!, p[1]!];
      });
    } else if (isNumberArrayInput(a) && a.length === 2) {
      queries = [[a[0]!, a[1]!]];
    } else {
      throw new TypeError('inpolygon: queryPoints must be a 2-D point or list of 2-D points');
    }
    if (typeof b === 'number' || isNumberArrayInput(b)) {
      throw new TypeError('inpolygon: polygon must be a 2-D vertex array or matrix');
    }
    const polyRows = nativeMatrixRows(b);
    if (!Array.isArray(polyRows)) {
      throw new TypeError('inpolygon: polygon must be a 2-D vertex array');
    }
    rings = splitNaNSeparatedVertices(polyRows);
  }

  const inArr = new Array<boolean>(queries.length);
  const onArr = new Array<boolean>(queries.length);
  for (let i = 0; i < queries.length; i++) {
    const [qx, qy] = queries[i]!;
    const status = pointInRingsStatus(qx, qy, rings);
    inArr[i] = status.inPolygon;
    onArr[i] = status.onBoundary;
  }
  return { in: inArr, on: onArr };
}

/**
 * Tests whether query points lie inside a {@link Polyshape} (MATLAB `isinterior` parity).
 *
 * Accepts `(ps, queryPoint)`, `(ps, queryPoints)`, or `(ps, xq, yq)`.
 */
export function isinterior(
  ps: Polyshape,
  xOrPoints: readonly number[] | readonly (readonly number[])[],
  y?: readonly number[]
): boolean[] {
  if (!(ps instanceof Polyshape)) {
    throw new TypeError('isinterior: first argument must be a Polyshape');
  }
  let queries: [number, number][];
  if (y !== undefined) {
    if (!isNumberArrayInput(xOrPoints) || !isNumberArrayInput(y) || xOrPoints.length !== y.length) {
      throw new TypeError('isinterior: x and y must be equal-length numeric arrays');
    }
    queries = xOrPoints.map((xv, i) => [xv, y[i]!]);
  } else if (isVertexArrayInput(xOrPoints)) {
    queries = xOrPoints.map((p) => {
      if (p.length !== 2) throw new RangeError('isinterior: every point must have length 2');
      return [p[0]!, p[1]!];
    });
  } else if (isNumberArrayInput(xOrPoints) && xOrPoints.length === 2) {
    queries = [[xOrPoints[0]!, xOrPoints[1]!]];
  } else {
    throw new TypeError('isinterior: expected query point(s)');
  }

  const rings = ps.boundaries.map((b) => b.vertices);
  return queries.map(([qx, qy]) => pointInRingsStatus(qx, qy, rings).inPolygon);
}

/**
 * Unified interiority predicate (MATLAB `isInterior` / `isinterior`):
 * - On a {@link DelaunayTriangulation}: returns `boolean[]` classifying triangles inside constraints.
 * - On a {@link Polyshape}: tests whether query point(s) lie inside the polyshape.
 */
export function isInterior(dt: DelaunayTriangulation): boolean[];
export function isInterior(
  ps: Polyshape,
  xOrPoints: readonly number[] | readonly (readonly number[])[],
  y?: readonly number[]
): boolean[];
export function isInterior(
  target: DelaunayTriangulation | Polyshape,
  xOrPoints?: readonly number[] | readonly (readonly number[])[],
  y?: readonly number[]
): boolean[] {
  if (target instanceof DelaunayTriangulation) {
    return target.isInterior();
  }
  if (target instanceof Polyshape) {
    if (xOrPoints === undefined) {
      throw new TypeError('isInterior: query points are required for a Polyshape');
    }
    return isinterior(target, xOrPoints, y);
  }
  throw new TypeError('isInterior: expected a Polyshape or DelaunayTriangulation instance');
}

/**
 * Pairwise intersection area matrix of axis-aligned rectangles (MATLAB `rectint` parity).
 *
 * Each rectangle row is `[x, y, width, height]` with non-negative `width` and `height`.
 *
 * @param aInput - Single rectangle `[x, y, w, h]` or `m x 4` array of rectangles.
 * @param bInput - Single rectangle `[x, y, w, h]` or `n x 4` array of rectangles.
 * @returns `m x n` matrix of intersection areas.
 */
export function rectint(
  aInput: readonly number[] | readonly (readonly number[])[],
  bInput: readonly number[] | readonly (readonly number[])[]
): number[][] {
  const normalizeRects = (
    input: readonly number[] | readonly (readonly number[])[],
    label: string
  ): [number, number, number, number][] => {
    if (!Array.isArray(input) || input.length === 0) {
      throw new TypeError(
        `rectint: ${label} must be a [x, y, w, h] rectangle or list of rectangles`
      );
    }
    const rows = isVertexArrayInput(input) ? input : [input];
    return rows.map((r) => {
      if (!Array.isArray(r) || r.length !== 4) {
        throw new RangeError(
          `rectint: every rectangle in ${label} must have 4 elements [x, y, w, h]`
        );
      }
      const x = r[0]!;
      const y = r[1]!;
      const w = r[2]!;
      const h = r[3]!;
      if (
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        !Number.isFinite(w) ||
        !Number.isFinite(h)
      ) {
        throw new RangeError(`rectint: rectangle entries must be finite`);
      }
      if (w < 0 || h < 0) {
        throw new RangeError(`rectint: rectangle width and height must be non-negative`);
      }
      return [x, y, w, h];
    });
  };

  const A = normalizeRects(aInput, 'A');
  const B = normalizeRects(bInput, 'B');
  return A.map(([ax, ay, aw, ah]) =>
    B.map(([bx, by, bw, bh]) => {
      const ix = Math.min(ax + aw, bx + bw) - Math.max(ax, bx);
      const iy = Math.min(ay + ah, by + bh) - Math.max(ay, by);
      return ix > 0 && iy > 0 ? ix * iy : 0;
    })
  );
}

/**
 * Generates a disk approximation ring centered at `(cx, cy)` with radius `r`.
 */
function diskRing(cx: number, cy: number, r: number, segments: number): Ring2D {
  const ring: Ring2D = [];
  for (let k = 0; k < segments; k++) {
    const th = (2 * Math.PI * k) / segments;
    ring.push([cx + r * Math.cos(th), cy + r * Math.sin(th)]);
  }
  return ring;
}

/**
 * Generates a square cap ring centered at `(cx, cy)` with half-width `r`.
 */
function squareCapRing(cx: number, cy: number, r: number): Ring2D {
  return [
    [cx - r, cy - r],
    [cx + r, cy - r],
    [cx + r, cy + r],
    [cx - r, cy + r],
  ];
}

/**
 * Generates a thick capsule/rectangle strip of half-width `r` around segment `(a, b)`.
 */
function edgeStripRing(ax: number, ay: number, bx: number, by: number, r: number): Ring2D | null {
  const dx = bx - ax;
  const dy = by - ay;
  const len = Math.hypot(dx, dy);
  if (len <= 1e-12) return null;
  const nx = (-dy / len) * r;
  const ny = (dx / len) * r;
  return [
    [ax - nx, ay - ny],
    [bx - nx, by - ny],
    [bx + nx, by + ny],
    [ax + nx, ay + ny],
  ];
}

/**
 * Computes a general positive (dilation) or negative (erosion) buffer around an
 * arbitrary 2-D {@link Polyshape}, polygon, or point (MATLAB `polybuffer` parity).
 *
 * Uses exact planar boolean union/difference of thickened boundary edges and
 * vertex joins, handling non-convex polygons, holes, and topology splits.
 *
 * @param input - A {@link Polyshape}, a 2-D polygon vertex array, or a single point `[x, y]`.
 * @param distance - Buffer distance (`> 0` expands, `< 0` erodes, `0` preserves).
 * @param options - Optional `{ jointType, miterLimit, arcResolution }`.
 * @returns Buffered {@link Polyshape}.
 */
export function polybuffer(
  input: Polyshape | readonly number[] | readonly (readonly number[])[],
  distance: number,
  options: PolybufferOptions = {}
): Polyshape {
  if (typeof distance !== 'number' || !Number.isFinite(distance)) {
    throw new RangeError('polybuffer: distance must be a finite number');
  }
  const jointType = options.jointType ?? 'round';
  const arcRes = options.arcResolution ?? 24;
  if (jointType !== 'round' && jointType !== 'miter' && jointType !== 'square') {
    throw new RangeError(`polybuffer: unsupported jointType "${String(jointType)}"`);
  }

  // Single-point buffer: disk (or square) of radius distance.
  if (isNumberArrayInput(input) && input.length === 2) {
    if (distance <= 0) return new Polyshape([], true);
    const ring =
      jointType === 'square'
        ? squareCapRing(input[0]!, input[1]!, distance)
        : diskRing(input[0]!, input[1]!, distance, arcRes);
    return Polyshape.fromRings([ring], true);
  }

  const ps = input instanceof Polyshape ? input : polyshape(input);
  if (ps.boundaries.length === 0) return new Polyshape([], true);
  if (distance === 0)
    return Polyshape.fromRings(
      ps.boundaries.map((b) => b.vertices),
      true
    );

  const absD = Math.abs(distance);
  // Build the union of edge strips + vertex caps around every boundary edge/vertex.
  let boundaryBand = new Polyshape([], true);

  const addShapeToBand = (ring: Ring2D | null): void => {
    if (ring === null) return;
    const piece = Polyshape.fromRings([ring], true);
    boundaryBand = boundaryBand.boundaries.length === 0 ? piece : polyUnion(boundaryBand, piece);
  };

  for (const b of ps.boundaries) {
    const verts = b.vertices;
    const m = verts.length;
    for (let i = 0; i < m; i++) {
      const a = verts[i]!;
      const next = verts[(i + 1) % m]!;
      addShapeToBand(edgeStripRing(a[0], a[1], next[0], next[1], absD));

      if (jointType === 'round') {
        addShapeToBand(diskRing(a[0], a[1], absD, arcRes));
      } else if (jointType === 'square') {
        addShapeToBand(squareCapRing(a[0], a[1], absD));
      } else {
        // Miter join at vertex a between incoming (prev -> a) and outgoing (a -> next).
        const prev = verts[(i + m - 1) % m]!;
        const d1x = a[0] - prev[0];
        const d1y = a[1] - prev[1];
        const l1 = Math.hypot(d1x, d1y);
        const d2x = next[0] - a[0];
        const d2y = next[1] - a[1];
        const l2 = Math.hypot(d2x, d2y);
        if (l1 > 1e-12 && l2 > 1e-12) {
          // Outward right normals for CCW boundary (or left for CW).
          const sgn = b.isHole ? -1 : 1;
          const n1x = (sgn * d1y) / l1;
          const n1y = (-sgn * d1x) / l1;
          const n2x = (sgn * d2y) / l2;
          const n2y = (-sgn * d2x) / l2;
          const bx = n1x + n2x;
          const by = n1y + n2y;
          const bLen = Math.hypot(bx, by);
          const miterLimit = options.miterLimit ?? 2;
          if (bLen > 1e-12) {
            const cosHalf = (bx * n1x + by * n1y) / bLen;
            const miterLen =
              cosHalf > 1e-6 ? Math.min(absD / cosHalf, absD * miterLimit) : absD * miterLimit;
            const mx = a[0] + (bx / bLen) * miterLen;
            const my = a[1] + (by / bLen) * miterLen;
            const p1: [number, number] = [a[0] + n1x * absD, a[1] + n1y * absD];
            const p2: [number, number] = [a[0] + n2x * absD, a[1] + n2y * absD];
            const quad: Ring2D = [a, p1, [mx, my], p2];
            if (signedRingArea(quad) < 0) quad.reverse();
            if (Math.abs(signedRingArea(quad)) > 1e-12) addShapeToBand(quad);
          }
          addShapeToBand(diskRing(a[0], a[1], absD * (1 - 1e-4), 8));
        }
      }
    }
  }

  return distance > 0 ? polyUnion(ps, boundaryBand) : polySubtract(ps, boundaryBand);
}

/**
 * Turning function representation for Arkin et al. (1991) L2 turning distance.
 */
interface TurningFunction {
  /** Breakpoint arc-length fractions `0 = s_0 < s_1 < ... < s_m = 1`. */
  s: number[];
  /** Constant cumulative angle on `[s_i, s_{i+1})`. */
  theta: number[];
  /** Mean angle `integral_0^1 theta(u) du`. */
  mean: number;
  /** Second moment `integral_0^1 theta(u)^2 du`. */
  energy: number;
}

function buildTurningFunction(ringInput: Ring2D): TurningFunction {
  const ring = cleanRing2D(ringInput);
  if (ring.length < 3) {
    throw new RangeError('turningdist: polygon must have at least 3 non-collinear vertices');
  }
  if (signedRingArea(ring) < 0) ring.reverse();

  const m = ring.length;
  const lens = new Array<number>(m);
  const dirs = new Array<number>(m);
  let perim = 0;
  for (let i = 0; i < m; i++) {
    const a = ring[i]!;
    const b = ring[(i + 1) % m]!;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const l = Math.hypot(dx, dy);
    lens[i] = l;
    dirs[i] = Math.atan2(dy, dx);
    perim += l;
  }

  const s: number[] = [0];
  const theta: number[] = new Array<number>(m);
  theta[0] = dirs[0]!;
  let acc = 0;
  for (let i = 0; i < m; i++) {
    acc += lens[i]! / perim;
    s.push(i === m - 1 ? 1 : acc);
    if (i + 1 < m) {
      let delta = dirs[i + 1]! - dirs[i]!;
      while (delta <= -Math.PI) delta += 2 * Math.PI;
      while (delta > Math.PI) delta -= 2 * Math.PI;
      theta[i + 1] = theta[i]! + delta;
    }
  }

  let mean = 0;
  let energy = 0;
  for (let i = 0; i < m; i++) {
    const w = s[i + 1]! - s[i]!;
    mean += w * theta[i]!;
    energy += w * theta[i]! * theta[i]!;
  }
  return { s, theta, mean, energy };
}

function evalTurningVal(tf: TurningFunction, u: number): number {
  let k = Math.floor(u);
  let frac = u - k;
  if (frac < 0) {
    frac += 1;
    k -= 1;
  }
  const m = tf.theta.length;
  let idx = m - 1;
  for (let i = 0; i < m; i++) {
    if (frac >= tf.s[i]! && frac < tf.s[i + 1]!) {
      idx = i;
      break;
    }
  }
  return tf.theta[idx]! + 2 * Math.PI * k;
}

/**
 * Exact Arkin et al. (1991) L2 turning-function distance between two simple 2-D
 * polygons (MATLAB `turningdist` parity).
 *
 * Invariant under translation, rotation, uniform scaling, and cyclic vertex
 * re-indexing (`0` iff the two polygons are similar).
 *
 * @param aInput - First {@link Polyshape} or 2-D vertex list.
 * @param bInput - Second {@link Polyshape} or 2-D vertex list.
 * @returns Non-negative L2 turning distance.
 */
export function turningdist(
  aInput: Polyshape | readonly (readonly number[])[],
  bInput: Polyshape | readonly (readonly number[])[]
): number {
  const extractRing = (x: Polyshape | readonly (readonly number[])[], label: string): Ring2D => {
    if (x instanceof Polyshape) {
      const outer = x.boundaries.find((b) => !b.isHole);
      if (!outer) throw new RangeError(`turningdist: ${label} is empty`);
      return outer.vertices.map((p) => [p[0], p[1]]);
    }
    if (!isVertexArrayInput(x)) {
      throw new TypeError(`turningdist: ${label} must be a Polyshape or 2-D vertex array`);
    }
    return x.map((p) => [p[0]!, p[1]!]);
  };

  const tfA = buildTurningFunction(extractRing(aInput, 'first polygon'));
  const tfB = buildTurningFunction(extractRing(bInput, 'second polygon'));

  // Exact minimum over t in [0, 1) occurs at one of the critical shift breakpoints
  // t_{ij} = (sA_i - sB_j) mod 1 (Arkin et al. 1991, Theorem 1).
  const candidateSet = new Set<number>([0]);
  for (let i = 0; i < tfA.theta.length; i++) {
    for (let j = 0; j < tfB.theta.length; j++) {
      let t = (tfA.s[i]! - tfB.s[j]!) % 1;
      if (t < 0) t += 1;
      candidateSet.add(t);
    }
  }

  let bestD2 = Infinity;
  for (const t of candidateSet) {
    // Collect all event breakpoints in [0, 1] of both Theta_A(u + t) and Theta_B(u).
    const events: number[] = [0, 1];
    for (let i = 0; i < tfA.theta.length; i++) {
      let u = (tfA.s[i]! - t) % 1;
      if (u < 0) u += 1;
      events.push(u);
    }
    for (let j = 0; j < tfB.theta.length; j++) {
      events.push(tfB.s[j]!);
    }
    events.sort((p, q) => p - q);

    // Two-pass centered L2 integral avoids catastrophic cancellation in i2 - i1^2:
    // mean = integral (Theta_A(u+t) - Theta_B(u)) du
    // min_theta integral (diff + theta)^2 = integral (diff - mean)^2 du.
    const segLens: number[] = [];
    const segDiffs: number[] = [];
    let meanDiff = 0;
    for (let k = 0; k + 1 < events.length; k++) {
      const a = events[k]!;
      const b = events[k + 1]!;
      const len = b - a;
      if (len <= 1e-15) continue;
      const mid = (a + b) * 0.5;
      const diff = evalTurningVal(tfA, mid + t) - evalTurningVal(tfB, mid);
      segLens.push(len);
      segDiffs.push(diff);
      meanDiff += len * diff;
    }
    let d2 = 0;
    for (let k = 0; k < segLens.length; k++) {
      const centered = segDiffs[k]! - meanDiff;
      d2 += segLens[k]! * centered * centered;
    }
    if (d2 < bestD2) bestD2 = d2;
  }

  return Math.sqrt(bestD2);
}
