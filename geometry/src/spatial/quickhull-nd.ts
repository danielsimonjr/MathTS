/**
 * General N-dimensional Quickhull engine (`d >= 2`) with hyperplane equations,
 * facet adjacency, exact surface area (`(d-1)`-content) and enclosed volume
 * (`d`-content).
 *
 * Also provides shared linear-algebra primitives (partial-pivoting solver,
 * determinant, complete-pivoting hyperplane normal, Gram-determinant simplex
 * content, and N-D circumsphere) used by `ConvexHull`, `Delaunay`, `Voronoi`,
 * `Triangulation`, and `Simplex`.
 *
 * @packageDocumentation
 */

/** A single facet produced by {@link quickhullND}. */
export interface HullFacetND {
  /** Vertex indices into the input point array (length `d`). */
  vertices: number[];
  /** Unit outward normal (length `d`). */
  normal: number[];
  /** Hyperplane offset `b` such that `normal · x + b <= 0` for every hull point. */
  offset: number;
  /** Adjacent facet indices parallel to `vertices` (`-1` if none). */
  neighbors: number[];
}

/** Structured output of {@link quickhullND}. */
export interface QuickhullNDResult {
  /** Spatial dimension `d >= 2`. */
  dimension: number;
  /** Indices of input points that lie on the hull (sorted ascending). */
  vertices: number[];
  /** Hull facets as vertex index arrays of length `d`. */
  simplices: number[][];
  /** Neighbor facet index for each facet ridge, parallel to `simplices`. */
  neighbors: number[][];
  /** Hyperplane equations `[n_0, ..., n_{d-1}, offset]` (SciPy convention). */
  equations: number[][];
  /** Surface `(d-1)`-content (perimeter in 2-D, surface area in 3-D). */
  area: number;
  /** Enclosed `d`-content (area in 2-D, volume in 3-D). */
  volume: number;
  /** Interior reference point strictly inside the hull. */
  interiorPoint: number[];
}

/**
 * Computes `n!` for non-negative integer `n`.
 *
 * @param n - Non-negative integer.
 * @returns Factorial `n!`.
 */
export function factorialInt(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

/**
 * Dot product of two equal-length numeric vectors.
 *
 * @param a - First vector.
 * @param b - Second vector.
 * @returns Scalar inner product `a · b`.
 */
export function dotVec(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i]! * b[i]!;
  return s;
}

/**
 * Euclidean norm of a numeric vector using `Math.hypot` scaling for overflow safety.
 *
 * @param v - Input vector.
 * @returns Euclidean length `‖v‖₂`.
 */
export function normVec(v: readonly number[]): number {
  return Math.hypot(...v);
}

/**
 * Solves a dense square linear system `A x = b` via Gaussian elimination with
 * partial pivoting. Returns `null` when `A` is singular.
 *
 * @param A - Square `n x n` matrix (not mutated).
 * @param b - Right-hand side vector of length `n` (not mutated).
 * @returns Solution vector `x`, or `null` if singular.
 */
export function solveLinearSystem(
  A: readonly (readonly number[])[],
  b: readonly number[]
): number[] | null {
  const n = A.length;
  if (n === 0 || b.length !== n) return null;
  const M: number[][] = new Array<number[]>(n);
  const rhs = b.slice();
  for (let i = 0; i < n; i++) M[i] = A[i]!.slice();

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let pivotMax = Math.abs(M[col]![col]!);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r]![col]!);
      if (v > pivotMax) {
        pivotMax = v;
        pivotRow = r;
      }
    }
    if (!(pivotMax > 1e-15)) return null;
    if (pivotRow !== col) {
      const tmp = M[col]!;
      M[col] = M[pivotRow]!;
      M[pivotRow] = tmp;
      const tb = rhs[col]!;
      rhs[col] = rhs[pivotRow]!;
      rhs[pivotRow] = tb;
    }
    const piv = M[col]![col]!;
    for (let r = col + 1; r < n; r++) {
      const factor = M[r]![col]! / piv;
      if (factor === 0) continue;
      M[r]![col] = 0;
      for (let c = col + 1; c < n; c++) {
        M[r]![c]! -= factor * M[col]![c]!;
      }
      rhs[r]! -= factor * rhs[col]!;
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let sum = rhs[i]!;
    for (let c = i + 1; c < n; c++) sum -= M[i]![c]! * x[c]!;
    x[i] = sum / M[i]![i]!;
  }
  return x;
}

/**
 * Inverts a dense square matrix `A` via Gauss-Jordan elimination with partial
 * pivoting. Returns `null` when singular.
 *
 * @param A - Square `n x n` matrix (not mutated).
 * @returns Inverse matrix `A^{-1}`, or `null` if singular.
 */
export function invertSquareMatrix(A: readonly (readonly number[])[]): number[][] | null {
  const n = A.length;
  if (n === 0) return [];
  const M: number[][] = new Array<number[]>(n);
  const inv: number[][] = new Array<number[]>(n);
  for (let i = 0; i < n; i++) {
    M[i] = A[i]!.slice();
    const row = new Array<number>(n).fill(0);
    row[i] = 1;
    inv[i] = row;
  }

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let pivotMax = Math.abs(M[col]![col]!);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r]![col]!);
      if (v > pivotMax) {
        pivotMax = v;
        pivotRow = r;
      }
    }
    if (!(pivotMax > 1e-15)) return null;
    if (pivotRow !== col) {
      const tmp = M[col]!;
      M[col] = M[pivotRow]!;
      M[pivotRow] = tmp;
      const ti = inv[col]!;
      inv[col] = inv[pivotRow]!;
      inv[pivotRow] = ti;
    }
    const piv = M[col]![col]!;
    for (let c = 0; c < n; c++) {
      M[col]![c]! /= piv;
      inv[col]![c]! /= piv;
    }
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r]![col]!;
      if (factor === 0) continue;
      for (let c = 0; c < n; c++) {
        M[r]![c]! -= factor * M[col]![c]!;
        inv[r]![c]! -= factor * inv[col]![c]!;
      }
    }
  }
  return inv;
}

/**
 * Exact determinant of a dense square matrix via Gaussian elimination with
 * partial pivoting.
 *
 * @param A - Square `n x n` matrix (not mutated).
 * @returns Scalar determinant `det(A)`.
 */
export function detSquareMatrix(A: readonly (readonly number[])[]): number {
  const n = A.length;
  if (n === 0) return 1;
  if (n === 1) return A[0]![0]!;
  if (n === 2) return A[0]![0]! * A[1]![1]! - A[0]![1]! * A[1]![0]!;
  if (n === 3) {
    const a = A[0]!;
    const b = A[1]!;
    const c = A[2]!;
    return (
      a[0]! * (b[1]! * c[2]! - b[2]! * c[1]!) -
      a[1]! * (b[0]! * c[2]! - b[2]! * c[0]!) +
      a[2]! * (b[0]! * c[1]! - b[1]! * c[0]!)
    );
  }
  const M: number[][] = new Array<number[]>(n);
  for (let i = 0; i < n; i++) M[i] = A[i]!.slice();
  let det = 1;
  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let pivotMax = Math.abs(M[col]![col]!);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r]![col]!);
      if (v > pivotMax) {
        pivotMax = v;
        pivotRow = r;
      }
    }
    if (pivotMax === 0) return 0;
    if (pivotRow !== col) {
      const tmp = M[col]!;
      M[col] = M[pivotRow]!;
      M[pivotRow] = tmp;
      det = -det;
    }
    const piv = M[col]![col]!;
    det *= piv;
    for (let r = col + 1; r < n; r++) {
      const factor = M[r]![col]! / piv;
      if (factor === 0) continue;
      for (let c = col + 1; c < n; c++) {
        M[r]![c]! -= factor * M[col]![c]!;
      }
    }
  }
  return det;
}

/**
 * Exact `k`-dimensional content (volume) of a `k`-simplex given by `k + 1`
 * vertices in `d`-dimensional space, computed via the Gram determinant
 * `sqrt(max(0, det(E E^T))) / k!`.
 *
 * @param vertices - Array of `k + 1` points in `R^d`.
 * @returns Non-negative `k`-dimensional measure of the simplex.
 */
export function simplexContent(vertices: readonly (readonly number[])[]): number {
  const k = vertices.length - 1;
  if (k <= 0) return k === 0 ? 1 : 0;
  const p0 = vertices[0]!;
  const d = p0.length;
  if (k === 1) {
    let s = 0;
    const p1 = vertices[1]!;
    for (let j = 0; j < d; j++) {
      const diff = p1[j]! - p0[j]!;
      s += diff * diff;
    }
    return Math.sqrt(s);
  }
  const E: number[][] = new Array<number[]>(k);
  for (let i = 0; i < k; i++) {
    const row = new Array<number>(d);
    const pi = vertices[i + 1]!;
    for (let j = 0; j < d; j++) row[j] = pi[j]! - p0[j]!;
    E[i] = row;
  }
  if (k === d) {
    return Math.abs(detSquareMatrix(E)) / factorialInt(k);
  }
  const G: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  for (let i = 0; i < k; i++) {
    for (let j = i; j < k; j++) {
      const v = dotVec(E[i]!, E[j]!);
      G[i]![j] = v;
      G[j]![i] = v;
    }
  }
  const detG = detSquareMatrix(G);
  return Math.sqrt(Math.max(0, detG)) / factorialInt(k);
}

/**
 * Computes the circumcenter and circumradius of a full-dimensional `d`-simplex
 * (`d + 1` points in `R^d`). Returns `null` when degenerate.
 *
 * @param vertices - `d + 1` points in `R^d`.
 * @returns `{ center, radius }` or `null` if the simplex is degenerate.
 */
export function circumsphereND(
  vertices: readonly (readonly number[])[]
): { center: number[]; radius: number } | null {
  const m = vertices.length;
  if (m < 2) return null;
  const d = vertices[0]!.length;
  if (m !== d + 1) return null;
  const p0 = vertices[0]!;
  const A: number[][] = new Array<number[]>(d);
  const rhs = new Array<number>(d);
  for (let i = 0; i < d; i++) {
    const pi = vertices[i + 1]!;
    const row = new Array<number>(d);
    let sq = 0;
    for (let j = 0; j < d; j++) {
      const diff = pi[j]! - p0[j]!;
      row[j] = 2 * diff;
      sq += diff * diff;
    }
    A[i] = row;
    rhs[i] = sq;
  }
  const rel = solveLinearSystem(A, rhs);
  if (rel === null) return null;
  const center = new Array<number>(d);
  for (let j = 0; j < d; j++) center[j] = p0[j]! + rel[j]!;
  const radius = normVec(rel);
  if (!Number.isFinite(radius)) return null;
  return { center, radius };
}

/**
 * Computes a unit normal vector orthogonal to the `(d - 1)` row vectors of `rows`
 * in `R^d` using complete-pivoting RREF. Returns `null` when rank < `d - 1`.
 */
function hyperplaneUnitNormal(rows: readonly (readonly number[])[], d: number): number[] | null {
  if (d === 2) {
    const vx = rows[0]![0]!;
    const vy = rows[0]![1]!;
    const len = Math.hypot(vx, vy);
    if (!(len > 1e-15)) return null;
    return [-vy / len, vx / len];
  }
  if (d === 3) {
    const a = rows[0]!;
    const b = rows[1]!;
    const nx = a[1]! * b[2]! - a[2]! * b[1]!;
    const ny = a[2]! * b[0]! - a[0]! * b[2]!;
    const nz = a[0]! * b[1]! - a[1]! * b[0]!;
    const len = Math.hypot(nx, ny, nz);
    if (!(len > 1e-15)) return null;
    return [nx / len, ny / len, nz / len];
  }

  const m = d - 1;
  const M: number[][] = new Array<number[]>(m);
  let maxEntry = 0;
  for (let i = 0; i < m; i++) {
    const row = rows[i]!.slice();
    for (let j = 0; j < d; j++) {
      const av = Math.abs(row[j]!);
      if (av > maxEntry) maxEntry = av;
    }
    M[i] = row;
  }
  if (!(maxEntry > 0)) return null;

  const usedCol = new Array<boolean>(d).fill(false);
  const pivotCols = new Array<number>(m).fill(-1);

  for (let row = 0; row < m; row++) {
    let bestR = row;
    let bestC = -1;
    let bestVal = 0;
    for (let r = row; r < m; r++) {
      for (let c = 0; c < d; c++) {
        if (usedCol[c]) continue;
        const v = Math.abs(M[r]![c]!);
        if (v > bestVal) {
          bestVal = v;
          bestR = r;
          bestC = c;
        }
      }
    }
    if (bestC < 0 || bestVal <= 1e-14 * maxEntry) return null;
    if (bestR !== row) {
      const tmp = M[row]!;
      M[row] = M[bestR]!;
      M[bestR] = tmp;
    }
    usedCol[bestC] = true;
    pivotCols[row] = bestC;
    const piv = M[row]![bestC]!;
    for (let c = 0; c < d; c++) M[row]![c]! /= piv;
    for (let r = 0; r < m; r++) {
      if (r === row) continue;
      const factor = M[r]![bestC]!;
      if (factor === 0) continue;
      for (let c = 0; c < d; c++) M[r]![c]! -= factor * M[row]![c]!;
    }
  }

  let freeCol = -1;
  for (let c = 0; c < d; c++) {
    if (!usedCol[c]) {
      freeCol = c;
      break;
    }
  }
  if (freeCol < 0) return null;

  const normal = new Array<number>(d).fill(0);
  normal[freeCol] = 1;
  for (let r = 0; r < m; r++) {
    normal[pivotCols[r]!] = -M[r]![freeCol]!;
  }
  const len = normVec(normal);
  if (!(len > 0) || !Number.isFinite(len)) return null;
  for (let j = 0; j < d; j++) normal[j]! /= len;
  return normal;
}

/** Internal mutable facet used during the N-D Quickhull expansion. */
interface ActiveFacet {
  id: number;
  vertices: number[];
  normal: number[];
  offset: number;
  neighbors: (ActiveFacet | null)[];
  outside: number[];
  furthestPoint: number;
  furthestDist: number;
  alive: boolean;
}

function ridgeKeyFromVerts(verts: readonly number[], skipPos: number): string {
  const arr: number[] = [];
  for (let i = 0; i < verts.length; i++) {
    if (i !== skipPos) arr.push(verts[i]!);
  }
  arr.sort((a, b) => a - b);
  return arr.join(',');
}

function sortedRidgeVerts(verts: readonly number[], skipPos: number): number[] {
  const arr: number[] = [];
  for (let i = 0; i < verts.length; i++) {
    if (i !== skipPos) arr.push(verts[i]!);
  }
  arr.sort((a, b) => a - b);
  return arr;
}

/**
 * Selects `d + 1` affinely independent vertices from `points` using greedy
 * Gram-Schmidt orthogonal distance maximization.
 */
function findInitialSimplex(points: readonly (readonly number[])[], d: number): number[] {
  const n = points.length;
  // Choose v0 with minimum coordinate along axis 0 (tie-broken lexicographically).
  let v0 = 0;
  for (let i = 1; i < n; i++) {
    for (let j = 0; j < d; j++) {
      if (points[i]![j]! < points[v0]![j]!) {
        v0 = i;
        break;
      }
      if (points[i]![j]! > points[v0]![j]!) break;
    }
  }

  const chosen: number[] = [v0];
  const chosenSet = new Set<number>([v0]);
  const basis: number[][] = [];
  const origin = points[v0]!;

  // Estimate coordinate scale for degeneracy check.
  let maxDistFromOrigin = 0;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < d; j++) {
      const diff = points[i]![j]! - origin[j]!;
      s += diff * diff;
    }
    if (s > maxDistFromOrigin) maxDistFromOrigin = s;
  }
  const scale = Math.sqrt(maxDistFromOrigin);
  if (!(scale > 1e-14)) {
    throw new Error('quickhullND: degenerate input (all points coincide)');
  }

  for (let k = 1; k <= d; k++) {
    let bestIdx = -1;
    let bestNormSq = -1;
    let bestProj: number[] = [];

    for (let i = 0; i < n; i++) {
      if (chosenSet.has(i)) continue;
      const vec = new Array<number>(d);
      for (let j = 0; j < d; j++) vec[j] = points[i]![j]! - origin[j]!;
      for (const b of basis) {
        const proj = dotVec(vec, b);
        for (let j = 0; j < d; j++) vec[j]! -= proj * b[j]!;
      }
      const nSq = dotVec(vec, vec);
      if (nSq > bestNormSq) {
        bestNormSq = nSq;
        bestIdx = i;
        bestProj = vec;
      }
    }

    if (bestIdx < 0 || Math.sqrt(bestNormSq) <= 1e-12 * scale) {
      throw new Error(`quickhullND: degenerate input (points do not span ${d}-dimensional space)`);
    }
    const bLen = Math.sqrt(bestNormSq);
    for (let j = 0; j < d; j++) bestProj[j]! /= bLen;
    basis.push(bestProj);
    chosen.push(bestIdx);
    chosenSet.add(bestIdx);
  }
  return chosen;
}

/**
 * Builds an oriented facet with unit outward normal away from `interiorPoint`.
 */
function createFacet(
  id: number,
  vertices: number[],
  points: readonly (readonly number[])[],
  interiorPoint: readonly number[],
  d: number
): ActiveFacet | null {
  const p0 = points[vertices[0]!]!;
  const rows: number[][] = new Array<number[]>(d - 1);
  for (let i = 1; i < d; i++) {
    const pi = points[vertices[i]!]!;
    const row = new Array<number>(d);
    for (let j = 0; j < d; j++) row[j] = pi[j]! - p0[j]!;
    rows[i - 1] = row;
  }
  const normal = hyperplaneUnitNormal(rows, d);
  if (normal === null) return null;

  let offset = -dotVec(normal, p0);
  const interiorSigned = dotVec(normal, interiorPoint) + offset;
  if (interiorSigned > 0) {
    for (let j = 0; j < d; j++) normal[j] = -normal[j]!;
    offset = -offset;
  }

  return {
    id,
    vertices: vertices.slice(),
    normal,
    offset,
    neighbors: new Array<ActiveFacet | null>(d).fill(null),
    outside: [],
    furthestPoint: -1,
    furthestDist: -1,
    alive: true,
  };
}

/**
 * Ensures positive outward orientation of a facet's vertex order relative to its
 * unit outward normal so 2-D edges run CCW and 3-D triangles satisfy right-hand
 * outward normal orientation.
 */
function orientFacetVertices(
  verts: number[],
  normal: readonly number[],
  points: readonly (readonly number[])[],
  d: number
): number[] {
  const out = verts.slice();
  if (d === 2) {
    const a = points[out[0]!]!;
    const b = points[out[1]!]!;
    // Outward normal of CCW edge a -> b is (dy, -dx).
    const crossDot = (b[1]! - a[1]!) * normal[0]! - (b[0]! - a[0]!) * normal[1]!;
    if (crossDot < 0) {
      const t = out[0]!;
      out[0] = out[1]!;
      out[1] = t;
    }
    return out;
  }
  if (d === 3) {
    const a = points[out[0]!]!;
    const b = points[out[1]!]!;
    const c = points[out[2]!]!;
    const ux = b[0]! - a[0]!;
    const uy = b[1]! - a[1]!;
    const uz = b[2]! - a[2]!;
    const vx = c[0]! - a[0]!;
    const vy = c[1]! - a[1]!;
    const vz = c[2]! - a[2]!;
    const cx = uy * vz - uz * vy;
    const cy = uz * vx - ux * vz;
    const cz = ux * vy - uy * vx;
    if (cx * normal[0]! + cy * normal[1]! + cz * normal[2]! < 0) {
      const t = out[1]!;
      out[1] = out[2]!;
      out[2] = t;
    }
    return out;
  }
  // General N-D: build matrix whose first (d-1) rows are (v_i - v_0) and last row is normal.
  const M: number[][] = new Array<number[]>(d);
  const p0 = points[out[0]!]!;
  for (let i = 1; i < d; i++) {
    const pi = points[out[i]!]!;
    const row = new Array<number>(d);
    for (let j = 0; j < d; j++) row[j] = pi[j]! - p0[j]!;
    M[i - 1] = row;
  }
  M[d - 1] = normal.slice();
  if (detSquareMatrix(M) < 0) {
    const t = out[d - 2]!;
    out[d - 2] = out[d - 1]!;
    out[d - 1] = t;
  }
  return out;
}

/**
 * Computes the N-dimensional convex hull (`d >= 2`) via Quickhull.
 *
 * @param points - Non-empty array of `d`-dimensional points (`n >= d + 1`).
 * @returns Full hull structure including vertices, simplices, neighbors,
 *   hyperplane equations, surface area, and enclosed volume.
 * @throws TypeError when `points` is not a valid finite point table.
 * @throws Error when fewer than `d + 1` points are supplied or the points are
 *   affinely degenerate.
 */
export function quickhullND(points: readonly (readonly number[])[]): QuickhullNDResult {
  if (!Array.isArray(points) || points.length === 0) {
    throw new TypeError('quickhullND: requires a non-empty array of points');
  }
  const first = points[0];
  if (!Array.isArray(first) || first.length < 2) {
    throw new TypeError('quickhullND: points must have dimension >= 2');
  }
  const d = first.length;
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const p = points[i];
    if (!Array.isArray(p) || p.length !== d) {
      throw new TypeError(`quickhullND: every point must have length ${d}`);
    }
    for (let j = 0; j < d; j++) {
      if (typeof p[j] !== 'number' || !Number.isFinite(p[j])) {
        throw new RangeError('quickhullND: all coordinates must be finite numbers');
      }
    }
  }
  if (n < d + 1) {
    throw new Error(`quickhullND: ${d}-D hull requires at least ${d + 1} points`);
  }

  // Coordinate scale for relative visibility tolerance.
  const mins = points[0]!.slice();
  const maxs = points[0]!.slice();
  for (let i = 1; i < n; i++) {
    const p = points[i]!;
    for (let j = 0; j < d; j++) {
      if (p[j]! < mins[j]!) mins[j] = p[j]!;
      if (p[j]! > maxs[j]!) maxs[j] = p[j]!;
    }
  }
  let diagSq = 0;
  for (let j = 0; j < d; j++) {
    const span = maxs[j]! - mins[j]!;
    diagSq += span * span;
  }
  const scale = Math.sqrt(diagSq);
  const tol = 1e-11 * Math.max(1, scale);

  const initSimplex = findInitialSimplex(points, d);
  const interiorPoint = new Array<number>(d).fill(0);
  for (const vi of initSimplex) {
    const p = points[vi]!;
    for (let j = 0; j < d; j++) interiorPoint[j]! += p[j]! / (d + 1);
  }

  let nextFacetId = 0;
  const facets: ActiveFacet[] = [];

  for (let skip = 0; skip <= d; skip++) {
    const verts: number[] = [];
    for (let i = 0; i <= d; i++) {
      if (i !== skip) verts.push(initSimplex[i]!);
    }
    const f = createFacet(nextFacetId++, verts, points, interiorPoint, d);
    if (f === null) {
      throw new Error('quickhullND: initial simplex produced a degenerate facet');
    }
    facets.push(f);
  }

  // Link initial simplex facets across shared (d-1)-ridges.
  const initRidgeMap = new Map<string, { facet: ActiveFacet; pos: number }>();
  for (const f of facets) {
    for (let pos = 0; pos < d; pos++) {
      const key = ridgeKeyFromVerts(f.vertices, pos);
      const mate = initRidgeMap.get(key);
      if (mate) {
        f.neighbors[pos] = mate.facet;
        mate.facet.neighbors[mate.pos] = f;
        initRidgeMap.delete(key);
      } else {
        initRidgeMap.set(key, { facet: f, pos });
      }
    }
  }

  const initSet = new Set<number>(initSimplex);
  // Assign every non-simplex point to the facet with largest positive signed distance.
  for (let i = 0; i < n; i++) {
    if (initSet.has(i)) continue;
    const p = points[i]!;
    let bestF: ActiveFacet | null = null;
    let bestDist = tol;
    for (const f of facets) {
      const dist = dotVec(f.normal, p) + f.offset;
      if (dist > bestDist) {
        bestDist = dist;
        bestF = f;
      }
    }
    if (bestF !== null) {
      bestF.outside.push(i);
      if (bestDist > bestF.furthestDist) {
        bestF.furthestDist = bestDist;
        bestF.furthestPoint = i;
      }
    }
  }

  // Main Quickhull expansion loop.
  for (;;) {
    let seedFacet: ActiveFacet | null = null;
    let maxDist = tol;
    for (const f of facets) {
      if (!f.alive || f.outside.length === 0) continue;
      if (f.furthestDist > maxDist) {
        maxDist = f.furthestDist;
        seedFacet = f;
      }
    }
    if (seedFacet === null) break;

    const eyeIdx = seedFacet.furthestPoint;
    const eyePt = points[eyeIdx]!;

    // BFS across neighbor links to find all facets visible from eyePt.
    const visible = new Set<ActiveFacet>([seedFacet]);
    const queue: ActiveFacet[] = [seedFacet];
    let qHead = 0;
    while (qHead < queue.length) {
      const cur = queue[qHead++]!;
      for (const nb of cur.neighbors) {
        if (nb === null || !nb.alive || visible.has(nb)) continue;
        const dist = dotVec(nb.normal, eyePt) + nb.offset;
        if (dist > tol) {
          visible.add(nb);
          queue.push(nb);
        }
      }
    }

    // Collect horizon ridges (ridges bordering a non-visible alive facet) and orphan points.
    const horizon: Array<{
      ridgeVerts: number[];
      boundaryFacet: ActiveFacet;
      boundaryPos: number;
    }> = [];
    const orphanPoints: number[] = [];

    for (const vf of visible) {
      vf.alive = false;
      for (const ptIdx of vf.outside) {
        if (ptIdx !== eyeIdx) orphanPoints.push(ptIdx);
      }
      vf.outside = [];
      for (let pos = 0; pos < d; pos++) {
        const nb = vf.neighbors[pos];
        if (nb !== null && nb.alive && !visible.has(nb)) {
          // Find the matching slot in nb pointing back to vf.
          const nbPos = nb.neighbors.indexOf(vf);
          if (nbPos >= 0) {
            horizon.push({
              ridgeVerts: sortedRidgeVerts(vf.vertices, pos),
              boundaryFacet: nb,
              boundaryPos: nbPos,
            });
          }
        }
      }
    }

    // Create new cone facets connecting each horizon ridge to eyeIdx.
    const newFacets: ActiveFacet[] = [];
    const newRidgeMap = new Map<string, { facet: ActiveFacet; pos: number }>();

    for (const h of horizon) {
      const verts = [...h.ridgeVerts, eyeIdx];
      const nf = createFacet(nextFacetId++, verts, points, interiorPoint, d);
      if (nf === null) continue;
      // The ridge opposite eyeIdx (at position d - 1) attaches to boundaryFacet.
      nf.neighbors[d - 1] = h.boundaryFacet;
      h.boundaryFacet.neighbors[h.boundaryPos] = nf;

      for (let pos = 0; pos < d - 1; pos++) {
        const key = ridgeKeyFromVerts(nf.vertices, pos);
        const mate = newRidgeMap.get(key);
        if (mate) {
          nf.neighbors[pos] = mate.facet;
          mate.facet.neighbors[mate.pos] = nf;
          newRidgeMap.delete(key);
        } else {
          newRidgeMap.set(key, { facet: nf, pos });
        }
      }
      facets.push(nf);
      newFacets.push(nf);
    }

    // Reassign orphan outside points to the newly created facets.
    for (const ptIdx of orphanPoints) {
      const p = points[ptIdx]!;
      let bestF: ActiveFacet | null = null;
      let bestDist = tol;
      for (const nf of newFacets) {
        const dist = dotVec(nf.normal, p) + nf.offset;
        if (dist > bestDist) {
          bestDist = dist;
          bestF = nf;
        }
      }
      if (bestF !== null) {
        bestF.outside.push(ptIdx);
        if (bestDist > bestF.furthestDist) {
          bestF.furthestDist = bestDist;
          bestF.furthestPoint = ptIdx;
        }
      }
    }
  }

  // Extract live facets and remap neighbor indices cleanly.
  const aliveFacets = facets.filter((f) => f.alive);
  const facetIndexMap = new Map<ActiveFacet, number>();
  for (let i = 0; i < aliveFacets.length; i++) facetIndexMap.set(aliveFacets[i]!, i);

  const simplices: number[][] = [];
  const neighbors: number[][] = [];
  const equations: number[][] = [];
  const vertexSet = new Set<number>();

  let totalArea = 0;
  let totalVolume = 0;

  for (let i = 0; i < aliveFacets.length; i++) {
    const f = aliveFacets[i]!;
    const oriented = orientFacetVertices(f.vertices, f.normal, points, d);
    // Align neighbor indices with the oriented vertex positions.
    const nbRow = new Array<number>(d).fill(-1);
    for (let pos = 0; pos < d; pos++) {
      const origPos = f.vertices.indexOf(oriented[pos]!);
      const nb = origPos >= 0 ? f.neighbors[origPos] : null;
      nbRow[pos] = nb !== null && nb.alive ? (facetIndexMap.get(nb) ?? -1) : -1;
    }

    simplices.push(oriented);
    neighbors.push(nbRow);
    equations.push([...f.normal, f.offset]);
    for (const v of oriented) vertexSet.add(v);

    const facetPts = oriented.map((vi) => points[vi]!);
    const fArea = simplexContent(facetPts);
    const height = Math.max(0, -(dotVec(f.normal, interiorPoint) + f.offset));
    totalArea += fArea;
    totalVolume += (fArea * height) / d;
  }

  const vertices = Array.from(vertexSet).sort((a, b) => a - b);

  return {
    dimension: d,
    vertices,
    simplices,
    neighbors,
    equations,
    area: totalArea,
    volume: totalVolume,
    interiorPoint,
  };
}
