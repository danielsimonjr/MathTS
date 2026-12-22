/**
 * N-dimensional Delaunay triangulation via parabolic lifting and N-D Quickhull,
 * mirroring `scipy.spatial.Delaunay` and MATLAB `delaunayn`.
 *
 * Provides `simplices`, `neighbors`, `equations`, `transform`, `convex_hull`,
 * `vertex_neighbor_vertices`, `find_simplex`, and `lift_points` for arbitrary
 * dimension `d >= 2`.
 *
 * @packageDocumentation
 */

import { nativeMatrixRows, type NativeMatrixInput } from '../native-matrix-rows.js';
import {
  detSquareMatrix,
  invertSquareMatrix,
  quickhullND,
  simplexContent,
} from './quickhull-nd.js';

/** CSR-formatted vertex adjacency graph mirroring `scipy.spatial.Delaunay.vertex_neighbor_vertices`. */
export interface VertexNeighborVertices {
  /** Row offset array of length `npoints + 1`. */
  indptr: number[];
  /** Concatenated neighbor vertex indices. */
  indices: number[];
}

function isPointBatch(
  x: readonly number[] | readonly (readonly number[])[]
): x is readonly (readonly number[])[] {
  return x.length > 0 && Array.isArray(x[0]);
}

function validatePointsND(points: number[][], fnName: string): { n: number; d: number } {
  if (!Array.isArray(points) || points.length === 0) {
    throw new TypeError(`${fnName}: requires a non-empty array of points`);
  }
  const first = points[0];
  if (!Array.isArray(first) || first.length < 2) {
    throw new TypeError(`${fnName}: points must have dimension >= 2`);
  }
  const d = first.length;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p = points[i];
    if (!Array.isArray(p) || p.length !== d) {
      throw new TypeError(`${fnName}: every point must have length ${d}`);
    }
    for (let j = 0; j < d; j++) {
      if (typeof p[j] !== 'number' || !Number.isFinite(p[j])) {
        throw new RangeError(`${fnName}: all coordinates must be finite numbers`);
      }
    }
  }
  if (n < d + 1) {
    throw new Error(`${fnName}: ${d}-D triangulation requires at least ${d + 1} points`);
  }
  return { n, d };
}

/**
 * Ensures positive orientation of a `d`-simplex (`det([v_0 - v_d, ..., v_{d-1} - v_d]) > 0`).
 */
function orientSimplexPositive(
  simplex: number[],
  points: readonly (readonly number[])[],
  d: number
): number[] {
  const out = simplex.slice();
  const last = points[out[d]!]!;
  const M: number[][] = new Array<number[]>(d);
  for (let i = 0; i < d; i++) {
    const pi = points[out[i]!]!;
    const row = new Array<number>(d);
    for (let j = 0; j < d; j++) row[j] = pi[j]! - last[j]!;
    M[i] = row;
  }
  if (detSquareMatrix(M) < 0) {
    const t = out[0]!;
    out[0] = out[1]!;
    out[1] = t;
  }
  return out;
}

/**
 * Builds the `scipy.spatial.Delaunay.transform` matrix for one simplex:
 * rows `0..d-1` hold `T^{-1}` where column `j` of `T` is `v_j - v_d`,
 * and row `d` holds `v_d`.
 */
function buildSimplexTransform(
  simplex: readonly number[],
  points: readonly (readonly number[])[],
  d: number
): number[][] {
  const vd = points[simplex[d]!]!;
  // Column j of T is (v_j - v_d), so T[row][col] = points[simplex[col]][row] - vd[row].
  const T: number[][] = Array.from({ length: d }, () => new Array<number>(d).fill(0));
  for (let col = 0; col < d; col++) {
    const vc = points[simplex[col]!]!;
    for (let row = 0; row < d; row++) {
      T[row]![col] = vc[row]! - vd[row]!;
    }
  }
  const Tinv = invertSquareMatrix(T);
  if (Tinv === null) {
    const zeros = Array.from({ length: d }, () => new Array<number>(d).fill(NaN));
    zeros.push(vd.slice());
    return zeros;
  }
  Tinv.push(vd.slice());
  return Tinv;
}

/**
 * Computes barycentric coordinates of point `x` in simplex `s` using its
 * precomputed `transform` entry (`b_0..b_{d-1} = T^{-1}(x - v_d)`,
 * `b_d = 1 - sum b_i`).
 */
export function barycentricFromTransform(
  transformEntry: readonly (readonly number[])[],
  x: readonly number[]
): number[] {
  const d = x.length;
  const vd = transformEntry[d]!;
  const diff = new Array<number>(d);
  for (let j = 0; j < d; j++) diff[j] = x[j]! - vd[j]!;

  const bary = new Array<number>(d + 1);
  let sum = 0;
  for (let i = 0; i < d; i++) {
    const row = transformEntry[i]!;
    let v = 0;
    for (let j = 0; j < d; j++) v += row[j]! * diff[j]!;
    bary[i] = v;
    sum += v;
  }
  bary[d] = 1 - sum;
  return bary;
}

/**
 * Computes lower-hull Delaunay simplices of `points` (`n > d + 1`) via parabolic
 * lifting to `R^(d+1)` with an artificial upper apex point. When points are
 * cospherical/cocircular, applies a tiny deterministic lift perturbation to
 * break ties cleanly while preserving the original unperturbed coordinates.
 */
function computeDelaunaySimplicesND(
  points: readonly (readonly number[])[],
  d: number
): { simplices: number[][]; equations: number[][] } {
  const n = points.length;

  // Compute centroid and scale for numerical conditioning of lifting map.
  const center = new Array<number>(d).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < d; j++) center[j]! += points[i]![j]! / n;
  }
  let maxNormSq = 0;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < d; j++) {
      const diff = points[i]![j]! - center[j]!;
      s += diff * diff;
    }
    if (s > maxNormSq) maxNormSq = s;
  }
  const scale = Math.sqrt(maxNormSq);
  if (!(scale > 1e-14)) {
    throw new Error('Delaunay: degenerate input (all points coincide)');
  }

  // Single-simplex fast path when n === d + 1.
  if (n === d + 1) {
    const vol = simplexContent(points);
    if (!(vol > 1e-13 * scale ** d)) {
      throw new Error(`Delaunay: degenerate input (points do not span ${d}-D space)`);
    }
    const simplex = orientSimplexPositive(
      Array.from({ length: d + 1 }, (_, i) => i),
      points,
      d
    );
    const eq = new Array<number>(d + 2).fill(0);
    eq[d] = -1;
    return { simplices: [simplex], equations: [eq] };
  }

  // Deduplicate exact identical points while remembering original representative indices.
  const uniqueMap = new Map<string, number>();
  const uniqueIndices: number[] = [];
  for (let i = 0; i < n; i++) {
    const key = points[i]!.join(',');
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, i);
      uniqueIndices.push(i);
    }
  }
  if (uniqueIndices.length < d + 1) {
    throw new Error(`Delaunay: fewer than ${d + 1} distinct points`);
  }

  const runLiftedHull = (jitter: number): { simplices: number[][]; equations: number[][] } => {
    const m = uniqueIndices.length;
    const lifted: number[][] = new Array<number[]>(m + 1);
    let maxZ = 0;
    const GOLDEN = 0.6180339887498949;
    for (let k = 0; k < m; k++) {
      const origIdx = uniqueIndices[k]!;
      const p = points[origIdx]!;
      const q = new Array<number>(d + 1);
      let z = 0;
      for (let j = 0; j < d; j++) {
        const qj = (p[j]! - center[j]!) / scale;
        q[j] = qj;
        z += qj * qj;
      }
      if (jitter > 0) {
        const frac = ((k + 1) * GOLDEN) % 1;
        z += jitter * (frac - 0.5);
      }
      q[d] = z;
      if (z > maxZ) maxZ = z;
      lifted[k] = q;
    }
    // Artificial apex strictly above the paraboloid closes the upper hull cleanly.
    const apex = new Array<number>(d + 1).fill(0);
    apex[d] = maxZ + 10;
    lifted[m] = apex;

    const hull = quickhullND(lifted);
    const simplices: number[][] = [];
    const equations: number[][] = [];
    const minVol = 1e-13 * scale ** d;

    for (let fi = 0; fi < hull.simplices.length; fi++) {
      const f = hull.simplices[fi]!;
      const eq = hull.equations[fi]!;
      // Discard upper-hull facets (attached to apex or normal[d] >= 0).
      if (f.includes(m)) continue;
      if (!(eq[d]! < -1e-12)) continue;
      const origSimplex = f.map((k) => uniqueIndices[k]!);
      const sPts = origSimplex.map((vi) => points[vi]!);
      if (simplexContent(sPts) <= minVol) continue;
      simplices.push(orientSimplexPositive(origSimplex, points, d));
      equations.push(eq.slice());
    }
    return { simplices, equations };
  };

  // First try exact unperturbed paraboloid lifting; if cospherical degeneracy causes
  // an error or omits any distinct point, retry with tiny deterministic tie-breaker.
  let result: { simplices: number[][]; equations: number[][] } | null = null;
  try {
    const exact = runLiftedHull(0);
    const covered = new Set<number>();
    for (const s of exact.simplices) for (const v of s) covered.add(v);
    if (exact.simplices.length > 0 && covered.size === uniqueIndices.length) {
      result = exact;
    }
  } catch {
    result = null;
  }

  if (result === null) {
    result = runLiftedHull(1e-9);
  }
  if (result.simplices.length === 0) {
    throw new Error(`Delaunay: degenerate input (points do not span ${d}-D space)`);
  }
  return result;
}

/**
 * N-dimensional Delaunay tessellation mirroring `scipy.spatial.Delaunay`.
 *
 * @example
 * const tri = new Delaunay([[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]);
 * tri.find_simplex([0.2, 0.2]); // simplex index >= 0
 * tri.find_simplex([2.0, 2.0]); // -1
 */
export class Delaunay {
  /** Spatial dimension `d >= 2`. */
  public readonly ndim: number;
  /** Input point coordinates (`n x d`). */
  public readonly points: number[][];
  /** Indices of points forming each `d`-simplex (`nsimplex x (d + 1)`). */
  public readonly simplices: number[][];
  /** Adjacent simplex indices opposite each vertex of each simplex (`-1` on hull). */
  public readonly neighbors: number[][];
  /** Hyperplane equations of the lifted lower-hull facets. */
  public readonly equations: number[][];
  /** Affine barycentric transforms `[T^{-1}; v_d]` for each simplex. */
  public readonly transform: number[][][];
  /** Boundary `(d-1)`-facets forming the convex hull of `points`. */
  public readonly convex_hull: number[][];
  /** CSR vertex adjacency graph `{ indptr, indices }`. */
  public readonly vertex_neighbor_vertices: VertexNeighborVertices;

  constructor(pointsInput: NativeMatrixInput<number[][]>) {
    const raw = nativeMatrixRows(pointsInput);
    const pts = raw.map((p) => p.slice());
    const { n, d } = validatePointsND(pts, 'Delaunay');
    this.ndim = d;
    this.points = pts;

    const { simplices, equations } = computeDelaunaySimplicesND(pts, d);
    this.simplices = simplices;
    this.equations = equations;

    const m = simplices.length;
    const neighbors: number[][] = Array.from({ length: m }, () =>
      new Array<number>(d + 1).fill(-1)
    );
    const facetMap = new Map<string, { simplex: number; opp: number }>();

    for (let si = 0; si < m; si++) {
      const s = simplices[si]!;
      for (let opp = 0; opp <= d; opp++) {
        const facet: number[] = [];
        for (let k = 0; k <= d; k++) {
          if (k !== opp) facet.push(s[k]!);
        }
        facet.sort((a, b) => a - b);
        const key = facet.join(',');
        const mate = facetMap.get(key);
        if (mate) {
          neighbors[si]![opp] = mate.simplex;
          neighbors[mate.simplex]![mate.opp] = si;
          facetMap.delete(key);
        } else {
          facetMap.set(key, { simplex: si, opp });
        }
      }
    }
    this.neighbors = neighbors;

    // Boundary facets (neighbors[si][opp] === -1) form the convex hull.
    const convexHullFacets: number[][] = [];
    for (let si = 0; si < m; si++) {
      const s = simplices[si]!;
      for (let opp = 0; opp <= d; opp++) {
        if (neighbors[si]![opp] === -1) {
          const facet: number[] = [];
          for (let k = 0; k <= d; k++) {
            if (k !== opp) facet.push(s[k]!);
          }
          convexHullFacets.push(facet);
        }
      }
    }
    this.convex_hull = convexHullFacets;

    // Precompute affine barycentric transform per simplex.
    this.transform = simplices.map((s) => buildSimplexTransform(s, pts, d));

    // Build CSR vertex_neighbor_vertices.
    const adjSets: Set<number>[] = Array.from({ length: n }, () => new Set<number>());
    for (const s of simplices) {
      for (let i = 0; i < s.length; i++) {
        for (let j = i + 1; j < s.length; j++) {
          adjSets[s[i]!]!.add(s[j]!);
          adjSets[s[j]!]!.add(s[i]!);
        }
      }
    }
    const indptr: number[] = [0];
    const indices: number[] = [];
    for (let i = 0; i < n; i++) {
      const sorted = Array.from(adjSets[i]!).sort((a, b) => a - b);
      for (const nb of sorted) indices.push(nb);
      indptr.push(indices.length);
    }
    this.vertex_neighbor_vertices = { indptr, indices };
  }

  /** Number of simplices in the tessellation. */
  public get nsimplex(): number {
    return this.simplices.length;
  }

  /** Number of input points. */
  public get npoints(): number {
    return this.points.length;
  }

  /**
   * Lifts point(s) onto the paraboloid `[...x, ||x||^2]`, mirroring
   * `scipy.spatial.Delaunay.lift_points`.
   *
   * @param x - Single point `number[]` or point array `number[][]`.
   * @returns Lifted point(s) with one extra coordinate `sum(x_j^2)`.
   */
  public lift_points(x: readonly number[]): number[];
  public lift_points(x: readonly (readonly number[])[]): number[][];
  public lift_points(x: readonly number[] | readonly (readonly number[])[]): number[] | number[][] {
    if (x.length === 0) return [];
    if (isPointBatch(x)) {
      return x.map((p) => this.liftSingle(p));
    }
    return this.liftSingle(x);
  }

  private liftSingle(p: readonly number[]): number[] {
    if (p.length !== this.ndim) {
      throw new RangeError(
        `Delaunay.lift_points: expected dimension ${this.ndim}, got ${p.length}`
      );
    }
    let sq = 0;
    const out = new Array<number>(this.ndim + 1);
    for (let j = 0; j < this.ndim; j++) {
      const v = p[j]!;
      out[j] = v;
      sq += v * v;
    }
    out[this.ndim] = sq;
    return out;
  }

  /**
   * Finds the simplex containing each query point, returning `-1` for points
   * outside the convex hull (mirrors `scipy.spatial.Delaunay.find_simplex`).
   *
   * @param xi - Single query point `number[]` or array of query points `number[][]`.
   * @param tol - Barycentric containment tolerance. Default `1e-12`.
   * @returns Simplex index (or `-1`) for a single point, or array of indices for a batch.
   */
  public find_simplex(xi: readonly number[], tol?: number): number;
  public find_simplex(xi: readonly (readonly number[])[], tol?: number): number[];
  public find_simplex(
    xi: readonly number[] | readonly (readonly number[])[],
    tol = 1e-12
  ): number | number[] {
    if (!Array.isArray(xi) || xi.length === 0) {
      throw new TypeError('Delaunay.find_simplex: query must be a non-empty point or point list');
    }
    if (isPointBatch(xi)) {
      return xi.map((p) => this.locateSingle(p, tol));
    }
    return this.locateSingle(xi, tol);
  }

  private locateSingle(p: readonly number[], tol: number): number {
    if (p.length !== this.ndim) {
      throw new RangeError(
        `Delaunay.find_simplex: expected dimension ${this.ndim}, got ${p.length}`
      );
    }
    for (let j = 0; j < this.ndim; j++) {
      if (!Number.isFinite(p[j]!)) return -1;
    }
    // Directed neighbor walk starting at simplex 0 with cycle guard, plus full scan fallback.
    const m = this.simplices.length;
    let cur = 0;
    const visited = new Set<number>();
    const maxSteps = Math.min(m, 4 * Math.ceil(Math.sqrt(m)) + 16);

    for (let step = 0; step < maxSteps && cur >= 0 && !visited.has(cur); step++) {
      visited.add(cur);
      const bary = barycentricFromTransform(this.transform[cur]!, p);
      let minVal = Infinity;
      let minIdx = -1;
      for (let k = 0; k <= this.ndim; k++) {
        if (bary[k]! < minVal) {
          minVal = bary[k]!;
          minIdx = k;
        }
      }
      if (minVal >= -tol) return cur;
      const next = this.neighbors[cur]![minIdx]!;
      if (next < 0) break;
      cur = next;
    }

    // Fallback linear scan guarantees exactness near non-convex walking boundaries.
    for (let si = 0; si < m; si++) {
      if (visited.has(si)) continue;
      const bary = barycentricFromTransform(this.transform[si]!, p);
      let ok = true;
      for (let k = 0; k <= this.ndim; k++) {
        if (!(bary[k]! >= -tol)) {
          ok = false;
          break;
        }
      }
      if (ok) return si;
    }
    return -1;
  }
}

/**
 * N-dimensional Delaunay tessellation (MATLAB `delaunayn` parity).
 *
 * @param pointsInput - Array of `d`-dimensional points (`d >= 2`, `n >= d + 1`).
 * @returns Simplex connectivity array (`nsimplex x (d + 1)`, 0-based vertex indices).
 * @example
 * delaunayn([[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]]); // [[0, 1, 2, 3]]
 */
export function delaunayn(pointsInput: NativeMatrixInput<number[][]>): number[][] {
  return new Delaunay(pointsInput).simplices.map((s) => s.slice());
}
