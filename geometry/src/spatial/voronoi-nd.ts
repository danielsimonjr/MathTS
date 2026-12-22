/**
 * N-dimensional Voronoi diagram mirroring `scipy.spatial.Voronoi` and MATLAB
 * `voronoin`, built as the exact geometric dual of {@link Delaunay}.
 *
 * Computes finite Voronoi vertices (Delaunay circumcenters), `ridge_points`,
 * `ridge_vertices`, `regions`, and `point_region` for arbitrary dimension `d >= 2`.
 *
 * @packageDocumentation
 */

import { nativeMatrixRows, type NativeMatrixInput } from '../native-matrix-rows.js';
import { Delaunay } from './delaunay-nd.js';
import { circumsphereND } from './quickhull-nd.js';

/** Result returned by {@link voronoin} (MATLAB N-D Voronoi convention). */
export interface VoronoinResult {
  /**
   * Voronoi vertices. Index `0` is the point at infinity `[Infinity, ..., Infinity]`
   * (matching MATLAB's `V(1, :) = Inf` in 0-based indexing); finite circumcenters
   * occupy indices `1..m`.
   */
  vertices: number[][];
  /**
   * Per input point, the indices into `vertices` forming its Voronoi cell
   * (containing `0` when the cell is unbounded).
   */
  regions: number[][];
}

/**
 * Sorts 2-D Voronoi region vertices counter-clockwise around the generator point.
 */
function orderRegion2D(
  vertexIndices: number[],
  vertices: readonly (readonly number[])[],
  generator: readonly number[],
  unbounded: boolean
): number[] {
  const finite = vertexIndices.slice().sort((a, b) => {
    const va = vertices[a]!;
    const vb = vertices[b]!;
    return (
      Math.atan2(va[1]! - generator[1]!, va[0]! - generator[0]!) -
      Math.atan2(vb[1]! - generator[1]!, vb[0]! - generator[0]!)
    );
  });
  return unbounded ? [-1, ...finite] : finite;
}

/**
 * N-dimensional Voronoi diagram mirroring `scipy.spatial.Voronoi`.
 *
 * Each Voronoi vertex is the circumcenter of a Delaunay `d`-simplex.
 * `ridge_points[k] = [p, q]` gives the pair of input points separated by ridge `k`,
 * and `ridge_vertices[k]` lists the Voronoi vertex indices bounding that ridge
 * (with `-1` denoting a vertex at infinity for unbounded ridges).
 *
 * @example
 * const vor = new Voronoi([[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]);
 * vor.vertices.length; // 4
 */
export class Voronoi {
  /** Spatial dimension `d >= 2`. */
  public readonly ndim: number;
  /** Input generator points (`n x d`). */
  public readonly points: number[][];
  /** Finite Voronoi vertices (circumcenters of Delaunay simplices). */
  public readonly vertices: number[][];
  /** Pairs of input point indices between which each Voronoi ridge lies. */
  public readonly ridge_points: [number, number][];
  /** Indices of Voronoi vertices forming each ridge (`-1` indicates infinity). */
  public readonly ridge_vertices: number[][];
  /** List of Voronoi regions; each entry lists Voronoi vertex indices (`-1` = infinity). */
  public readonly regions: number[][];
  /** Index into {@link regions} for each input point (`point_region[i]`). */
  public readonly point_region: number[];

  constructor(pointsInput: NativeMatrixInput<number[][]>) {
    const raw = nativeMatrixRows(pointsInput);
    const pts = raw.map((p) => p.slice());
    const del = new Delaunay(pts);
    const d = del.ndim;
    const n = del.npoints;
    this.ndim = d;
    this.points = pts;

    // Compute Voronoi vertex (circumcenter) per Delaunay simplex.
    const vertices: number[][] = [];
    const simplexToVertex: number[] = new Array<number>(del.simplices.length).fill(-1);
    for (let si = 0; si < del.simplices.length; si++) {
      const s = del.simplices[si]!;
      const sPts = s.map((vi) => pts[vi]!);
      const cc = circumsphereND(sPts);
      if (cc === null) continue;
      simplexToVertex[si] = vertices.length;
      vertices.push(cc.center);
    }
    this.vertices = vertices;

    // Identify hull vertices (points lying on at least one convex hull facet => unbounded cell).
    const hullVertices = new Set<number>();
    const hullEdges = new Set<string>();
    for (const facet of del.convex_hull) {
      for (let i = 0; i < facet.length; i++) {
        hullVertices.add(facet[i]!);
        for (let j = i + 1; j < facet.length; j++) {
          const lo = Math.min(facet[i]!, facet[j]!);
          const hi = Math.max(facet[i]!, facet[j]!);
          hullEdges.add(`${lo},${hi}`);
        }
      }
    }

    // Build ridge_points and ridge_vertices from Delaunay edges.
    // Every Delaunay edge (p, q) is dual to a Voronoi (d-1)-ridge between generators p and q,
    // whose vertices are the circumcenters of all Delaunay simplices containing both p and q.
    const edgeToSimplices = new Map<string, { pair: [number, number]; simplices: number[] }>();
    for (let si = 0; si < del.simplices.length; si++) {
      const vIdx = simplexToVertex[si]!;
      if (vIdx < 0) continue;
      const s = del.simplices[si]!;
      for (let i = 0; i < s.length; i++) {
        for (let j = i + 1; j < s.length; j++) {
          const lo = Math.min(s[i]!, s[j]!);
          const hi = Math.max(s[i]!, s[j]!);
          const key = `${lo},${hi}`;
          let entry = edgeToSimplices.get(key);
          if (!entry) {
            entry = { pair: [lo, hi], simplices: [] };
            edgeToSimplices.set(key, entry);
          }
          entry.simplices.push(vIdx);
        }
      }
    }

    const ridge_points: [number, number][] = [];
    const ridge_vertices: number[][] = [];
    for (const [key, entry] of edgeToSimplices) {
      ridge_points.push(entry.pair);
      const isUnboundedRidge = hullEdges.has(key) || (d === 2 && entry.simplices.length < 2);
      const rVerts = isUnboundedRidge ? [-1, ...entry.simplices] : entry.simplices.slice();
      ridge_vertices.push(rVerts);
    }
    this.ridge_points = ridge_points;
    this.ridge_vertices = ridge_vertices;

    // Build regions and point_region (index 0 is empty [] matching SciPy's convention).
    const perPointVerts: Set<number>[] = Array.from({ length: n }, () => new Set<number>());
    for (let si = 0; si < del.simplices.length; si++) {
      const vIdx = simplexToVertex[si]!;
      if (vIdx < 0) continue;
      for (const pIdx of del.simplices[si]!) {
        perPointVerts[pIdx]!.add(vIdx);
      }
    }

    const regions: number[][] = [[]];
    const point_region: number[] = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      const verts = Array.from(perPointVerts[i]!);
      const unbounded = hullVertices.has(i);
      const ordered =
        d === 2
          ? orderRegion2D(verts, vertices, pts[i]!, unbounded)
          : unbounded
            ? [-1, ...verts.sort((a, b) => a - b)]
            : verts.sort((a, b) => a - b);
      point_region[i] = regions.length;
      regions.push(ordered);
    }
    this.regions = regions;
    this.point_region = point_region;
  }

  /** Number of input points. */
  public get npoints(): number {
    return this.points.length;
  }
}

/**
 * N-dimensional Voronoi diagram (MATLAB `voronoin` parity).
 *
 * Returns `{ vertices, regions }` where `vertices[0]` is `[Infinity, ..., Infinity]`
 * representing the point at infinity and `regions[i]` contains the vertex indices
 * (0-based into `vertices`, with `0` for unbounded regions) of input point `i`.
 *
 * @param pointsInput - Array of `d`-dimensional points (`d >= 2`, `n >= d + 1`).
 * @returns `{ vertices, regions }` in MATLAB `voronoin` layout (0-based).
 */
export function voronoin(pointsInput: NativeMatrixInput<number[][]>): VoronoinResult {
  const vor = new Voronoi(pointsInput);
  const infVertex = new Array<number>(vor.ndim).fill(Infinity);
  const vertices: number[][] = [infVertex, ...vor.vertices.map((v) => v.slice())];
  const regions: number[][] = vor.point_region.map((rIdx) =>
    vor.regions[rIdx]!.map((vIdx) => (vIdx === -1 ? 0 : vIdx + 1))
  );
  return { vertices, regions };
}
