/**
 * Distances, boolean dissimilarities, canonical warping distance, exact Euclidean
 * distance transform, morphological geodesic reconstruction, and geometric mean filter
 * for #1656 (Mathematica parity).
 *
 * @packageDocumentation
 */

import { assertIntRange } from './region-types.js';

/** Metric option for {@link distanceTransform}. */
export type DistanceTransformMetric = 'euclidean' | 'manhattan' | 'chessboard';

/** Options for {@link canonicalWarpingDistance}. */
export interface CanonicalWarpingOptions {
  /** Optional Sakoe-Chiba band radius (`>= 0`). */
  window?: number;
  /** Maximum CCA-DTW alternating iterations (default `20`). */
  maxIterations?: number;
  /** Number of canonical projection dimensions to keep (default `min(d1, d2)`). */
  dimensionsToKeep?: number;
  /** Ridge regularization added to covariance diagonals in CCA (default `1e-9`). */
  lambda?: number;
  /** Optional initial 0-based index correspondence `[idx1, idx2]`. */
  init?: readonly [readonly number[], readonly number[]];
  /** Custom elementwise distance function on projected vectors (defaults to Euclidean distance). */
  distanceFunction?: (a: readonly number[], b: readonly number[]) => number;
}

/** Options for {@link featureDistance}. */
export interface FeatureDistanceOptions {
  /** Named distance metric or custom callback. */
  distanceFunction?:
    | 'euclidean'
    | 'manhattan'
    | 'chebyshev'
    | 'cosine'
    | 'damerauLevenshtein'
    | ((a: unknown, b: unknown) => number);
}

/** Options for morphological geodesic operations ({@link geodesicDilation}, {@link geodesicErosion}, {@link geodesicOpening}, {@link geodesicClosing}). */
export interface GeodesicMorphologyOptions {
  /** Maximum iterations (default `Infinity` — run to idempotence). */
  iterations?: number;
  /** Include diagonal neighbors in 2-D (`true` = 8-connectivity, `false` = 4-connectivity; default `true`). */
  cornerNeighbors?: boolean;
}

// =============================================================================
// Structural / String / Boolean Distances
// =============================================================================

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a === 'number' && typeof b === 'number') {
    return a === b;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  if (a instanceof Float64Array && b instanceof Float64Array) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }
  return false;
}

/**
 * Discrete indicator distance matching Mathematica `BinaryDistance[u, v]`.
 *
 * Returns `0` when `u` and `v` are structurally equal and `1` otherwise.
 *
 * @param u - First value (scalar, string, or array)
 * @param v - Second value (scalar, string, or array)
 * @returns `0` if equal, `1` if unequal
 */
export function binaryDistance(u: unknown, v: unknown): 0 | 1 {
  return deepEqual(u, v) ? 0 : 1;
}

/**
 * Unrestricted Damerau-Levenshtein edit distance (allowing insertions, deletions,
 * substitutions, and adjacent transpositions) matching Mathematica
 * `DamerauLevenshteinDistance[u, v]`.
 *
 * Implements the Lowrance-Wagner exact algorithm so e.g.
 * `damerauLevenshteinDistance('ca', 'abc') === 2`. Accepts strings or arbitrary arrays.
 *
 * @param u - First string or sequence
 * @param v - Second string or sequence
 * @returns Minimum number of single-character/element edit operations
 */
export function damerauLevenshteinDistance(
  u: string | readonly unknown[],
  v: string | readonly unknown[]
): number {
  let a: readonly unknown[];
  let b: readonly unknown[];
  if (typeof u === 'string' && typeof v === 'string') {
    a = Array.from(u);
    b = Array.from(v);
  } else if (Array.isArray(u) && Array.isArray(v)) {
    a = u;
    b = v;
  } else {
    throw new TypeError(
      'damerauLevenshteinDistance: both arguments must be strings or both must be arrays'
    );
  }
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const maxDist = m + n;
  // Allocate (m + 2) x (n + 2) table with sentinel row/col 0 = maxDist
  const cols = n + 2;
  const H = new Int32Array((m + 2) * cols);
  H[0] = maxDist;
  for (let i = 0; i <= m; i++) {
    H[(i + 1) * cols] = maxDist;
    H[(i + 1) * cols + 1] = i;
  }
  for (let j = 0; j <= n; j++) {
    H[j + 1] = maxDist;
    H[cols + j + 1] = j;
  }

  // Last seen 1-based row index in `a` for each distinct symbol
  const da = new Map<unknown, number>();
  for (let i = 1; i <= m; i++) {
    let db = 0;
    const ai = a[i - 1];
    for (let j = 1; j <= n; j++) {
      const bj = b[j - 1];
      const i1 = da.get(bj) ?? 0;
      const j1 = db;
      let cost = 1;
      if (Object.is(ai, bj)) {
        cost = 0;
        db = j;
      }
      const sub = H[i * cols + j] + cost;
      const ins = H[(i + 1) * cols + j] + 1;
      const del = H[i * cols + (j + 1)] + 1;
      const trans = H[i1 * cols + j1] + (i - i1 - 1) + 1 + (j - j1 - 1);
      H[(i + 1) * cols + (j + 1)] = Math.min(sub, ins, del, trans);
    }
    da.set(ai, i);
  }
  return H[(m + 1) * cols + (n + 1)];
}

function toBoolVector(fn: string, x: unknown): boolean[] {
  if (x instanceof Float64Array) {
    const out = new Array<boolean>(x.length);
    for (let i = 0; i < x.length; i++) {
      if (Number.isNaN(x[i])) throw new RangeError(`${fn}: input contains NaN`);
      out[i] = x[i] !== 0;
    }
    return out;
  }
  if (!Array.isArray(x)) {
    throw new TypeError(`${fn}: expected a boolean or numeric array`);
  }
  const out = new Array<boolean>(x.length);
  for (let i = 0; i < x.length; i++) {
    const v = x[i];
    if (typeof v === 'boolean') {
      out[i] = v;
    } else if (typeof v === 'number') {
      if (Number.isNaN(v)) throw new RangeError(`${fn}: input contains NaN`);
      out[i] = v !== 0;
    } else {
      throw new TypeError(`${fn}: elements must be booleans or numbers, got ${typeof v}`);
    }
  }
  return out;
}

/**
 * Sørensen-Dice dissimilarity between two boolean/binary vectors, matching
 * Mathematica `DiceDissimilarity[u, v]` and `scipy.spatial.distance.dice(u, v)`.
 *
 * Defined as `(c_TF + c_FT) / (2 * c_TT + c_TF + c_FT)` (returns `0` when both
 * vectors are all-false/zero).
 *
 * @param u - First boolean or binary numeric vector
 * @param v - Second boolean or binary numeric vector of equal length
 * @returns Dissimilarity in `[0, 1]`
 */
export function diceDissimilarity(
  u: readonly (boolean | number)[] | Float64Array,
  v: readonly (boolean | number)[] | Float64Array
): number {
  const a = toBoolVector('diceDissimilarity', u);
  const b = toBoolVector('diceDissimilarity', v);
  if (a.length !== b.length) {
    throw new RangeError(
      `diceDissimilarity: vectors must have equal length (${a.length} vs ${b.length})`
    );
  }
  let ctt = 0;
  let ctf = 0;
  let cft = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] && b[i]) ctt++;
    else if (a[i] && !b[i]) ctf++;
    else if (!a[i] && b[i]) cft++;
  }
  const denom = 2 * ctt + ctf + cft;
  return denom === 0 ? 0 : (ctf + cft) / denom;
}

/**
 * Jaccard dissimilarity between two boolean/binary vectors, matching Mathematica
 * `JaccardDissimilarity[u, v]` and `scipy.spatial.distance.jaccard(u, v)`.
 *
 * Defined as `(c_TF + c_FT) / (c_TT + c_TF + c_FT)` (returns `0` when both
 * vectors are all-false/zero).
 *
 * @param u - First boolean or binary numeric vector
 * @param v - Second boolean or binary numeric vector of equal length
 * @returns Dissimilarity in `[0, 1]`
 */
export function jaccardDissimilarity(
  u: readonly (boolean | number)[] | Float64Array,
  v: readonly (boolean | number)[] | Float64Array
): number {
  const a = toBoolVector('jaccardDissimilarity', u);
  const b = toBoolVector('jaccardDissimilarity', v);
  if (a.length !== b.length) {
    throw new RangeError(
      `jaccardDissimilarity: vectors must have equal length (${a.length} vs ${b.length})`
    );
  }
  let ctt = 0;
  let ctf = 0;
  let cft = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] && b[i]) ctt++;
    else if (a[i] && !b[i]) ctf++;
    else if (!a[i] && b[i]) cft++;
  }
  const denom = ctt + ctf + cft;
  return denom === 0 ? 0 : (ctf + cft) / denom;
}

function toNumericVec(fn: string, x: unknown): number[] {
  if (typeof x === 'number') return [x];
  if (x instanceof Float64Array) return Array.from(x);
  if (Array.isArray(x)) {
    const out = new Array<number>(x.length);
    for (let i = 0; i < x.length; i++) {
      if (typeof x[i] !== 'number') {
        throw new TypeError(`${fn}: expected numeric feature vector`);
      }
      out[i] = x[i];
    }
    return out;
  }
  throw new TypeError(`${fn}: expected numeric scalar, array, or string`);
}

/**
 * Distance between extracted feature representations, matching Mathematica
 * `FeatureDistance[u, v]`.
 *
 * Defaults to Euclidean distance for numeric scalars/vectors, and normalized
 * Damerau-Levenshtein distance for strings. Supports `'euclidean'`, `'manhattan'`,
 * `'chebyshev'`, `'cosine'`, `'damerauLevenshtein'`, or a custom callback.
 *
 * @param u - First feature value (number, numeric vector, or string)
 * @param v - Second feature value
 * @param opts - Optional {@link FeatureDistanceOptions}
 * @returns Non-negative feature distance
 */
export function featureDistance(
  u: number | string | readonly number[] | Float64Array,
  v: number | string | readonly number[] | Float64Array,
  opts?: FeatureDistanceOptions
): number {
  if (opts !== undefined && (typeof opts !== 'object' || opts === null || Array.isArray(opts))) {
    throw new TypeError(`featureDistance: opts must be an options object, got ${typeof opts}`);
  }
  const metric = opts?.distanceFunction;
  if (typeof metric === 'function') {
    const res = metric(u, v);
    if (typeof res !== 'number') {
      throw new TypeError('featureDistance: custom distanceFunction must return a number');
    }
    return res;
  }
  if (typeof u === 'string' && typeof v === 'string') {
    if (metric === undefined || metric === 'damerauLevenshtein') {
      const d = damerauLevenshteinDistance(u, v);
      const maxLen = Math.max(u.length, v.length);
      return metric === 'damerauLevenshtein' ? d : maxLen === 0 ? 0 : d / maxLen;
    }
    throw new RangeError(`featureDistance: metric '${metric}' is not supported for string inputs`);
  }
  if (metric === 'damerauLevenshtein') {
    if (Array.isArray(u) && Array.isArray(v)) {
      return damerauLevenshteinDistance(u, v);
    }
    throw new TypeError('featureDistance: damerauLevenshtein requires strings or arrays');
  }
  const a = toNumericVec('featureDistance', u);
  const b = toNumericVec('featureDistance', v);
  if (a.length !== b.length) {
    throw new RangeError(
      `featureDistance: feature vectors must have equal length (${a.length} vs ${b.length})`
    );
  }
  if (a.length === 0) return 0;
  for (let i = 0; i < a.length; i++) {
    if (Number.isNaN(a[i]) || Number.isNaN(b[i])) return NaN;
  }
  const m = metric ?? 'euclidean';
  if (m === 'euclidean') {
    let s = 0;
    for (let i = 0; i < a.length; i++) {
      const d = a[i] - b[i];
      s += d * d;
    }
    return Math.sqrt(s);
  }
  if (m === 'manhattan') {
    let s = 0;
    for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
    return s;
  }
  if (m === 'chebyshev') {
    let mx = 0;
    for (let i = 0; i < a.length; i++) mx = Math.max(mx, Math.abs(a[i] - b[i]));
    return mx;
  }
  if (m === 'cosine') {
    let dot = 0;
    let na = 0;
    let nb = 0;
    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i];
      na += a[i] * a[i];
      nb += b[i] * b[i];
    }
    if (na === 0 || nb === 0) return na === 0 && nb === 0 ? 0 : 1;
    return 1 - dot / (Math.sqrt(na) * Math.sqrt(nb));
  }
  throw new RangeError(`featureDistance: unknown distanceFunction '${String(m)}'`);
}

// =============================================================================
// Canonical Warping Distance (Mathematica CanonicalWarpingDistance)
// =============================================================================

function vecEuclidean(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    s += d * d;
  }
  return Math.sqrt(s);
}

/** Convert scalar or vector sequence into a rectangular matrix `T x d`. */
function toSequenceMatrix(
  fn: string,
  seq: readonly (number | readonly number[])[] | Float64Array
): { mat: number[][]; hasNaN: boolean } {
  const arr: readonly (number | readonly number[])[] =
    seq instanceof Float64Array ? Array.from(seq) : seq;
  if (!Array.isArray(arr)) {
    throw new TypeError(`${fn}: sequence must be an array`);
  }
  if (arr.length === 0) return { mat: [], hasNaN: false };
  const first = arr[0];
  let hasNaN = false;
  if (typeof first === 'number') {
    const mat: number[][] = [];
    for (let i = 0; i < arr.length; i++) {
      const v = arr[i];
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: mixed scalar and non-scalar elements at index ${i}`);
      }
      if (Number.isNaN(v)) hasNaN = true;
      else if (!Number.isFinite(v)) {
        throw new RangeError(`${fn}: sequence element must be finite, got ${v}`);
      }
      mat.push([v]);
    }
    return { mat, hasNaN };
  }
  if (Array.isArray(first)) {
    const d = first.length;
    if (d === 0) throw new RangeError(`${fn}: sequence vectors must be non-empty`);
    const mat: number[][] = [];
    for (let i = 0; i < arr.length; i++) {
      const row = arr[i];
      if (!Array.isArray(row)) {
        throw new TypeError(`${fn}: expected vector element at index ${i}`);
      }
      if (row.length !== d) {
        throw new RangeError(`${fn}: inconsistent vector dimension (${row.length} vs ${d})`);
      }
      const copy = new Array<number>(d);
      for (let j = 0; j < d; j++) {
        const v = row[j];
        if (typeof v !== 'number') {
          throw new TypeError(`${fn}: vector coordinates must be numbers`);
        }
        if (Number.isNaN(v)) hasNaN = true;
        else if (!Number.isFinite(v)) {
          throw new RangeError(`${fn}: vector coordinates must be finite, got ${v}`);
        }
        copy[j] = v;
      }
      mat.push(copy);
    }
    return { mat, hasNaN };
  }
  throw new TypeError(`${fn}: sequence elements must be numbers or numeric vectors`);
}

/** Cyclic Jacobi eigendecomposition of a small real symmetric `n x n` matrix. */
function symJacobiEigen(A: readonly (readonly number[])[]): {
  values: number[];
  vectors: number[][];
} {
  const n = A.length;
  const M = A.map((row) => row.slice());
  const V: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
  );
  if (n <= 1) {
    return { values: n === 1 ? [M[0][0]] : [], vectors: V };
  }
  for (let sweep = 0; sweep < 64; sweep++) {
    let maxOff = 0;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = Math.abs(M[p][q]);
        if (apq > maxOff) maxOff = apq;
      }
    }
    if (maxOff <= 1e-15) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = M[p][q];
        if (Math.abs(apq) <= 1e-15) continue;
        const app = M[p][p];
        const aqq = M[q][q];
        const tau = (aqq - app) / (2 * apq);
        const t =
          tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;
        M[p][p] = app - t * apq;
        M[q][q] = aqq + t * apq;
        M[p][q] = 0;
        M[q][p] = 0;
        for (let r = 0; r < n; r++) {
          if (r === p || r === q) continue;
          const mrp = M[r][p];
          const mrq = M[r][q];
          M[r][p] = c * mrp - s * mrq;
          M[p][r] = M[r][p];
          M[r][q] = s * mrp + c * mrq;
          M[q][r] = M[r][q];
        }
        for (let r = 0; r < n; r++) {
          const vrp = V[r][p];
          const vrq = V[r][q];
          V[r][p] = c * vrp - s * vrq;
          V[r][q] = s * vrp + c * vrq;
        }
      }
    }
  }
  const values = Array.from({ length: n }, (_, i) => M[i][i]);
  return { values, vectors: V };
}

/** Symmetric inverse square root `S^{-1/2}` via Jacobi eigendecomposition. */
function symInvSqrt(S: readonly (readonly number[])[], eps: number): number[][] {
  const n = S.length;
  const { values, vectors } = symJacobiEigen(S);
  const out: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let k = 0; k < n; k++) {
    const scale = values[k] > eps ? 1 / Math.sqrt(values[k]) : 0;
    if (scale === 0) continue;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        out[i][j] += scale * vectors[i][k] * vectors[j][k];
      }
    }
  }
  return out;
}

/** Multiply `A (r x k)` by `B (k x c)`. */
function matMul(A: readonly (readonly number[])[], B: readonly (readonly number[])[]): number[][] {
  const r = A.length;
  const k = B.length;
  const c = k > 0 ? B[0].length : 0;
  const out: number[][] = Array.from({ length: r }, () => new Array<number>(c).fill(0));
  for (let i = 0; i < r; i++) {
    for (let t = 0; t < k; t++) {
      const ait = A[i][t];
      if (ait === 0) continue;
      for (let j = 0; j < c; j++) {
        out[i][j] += ait * B[t][j];
      }
    }
  }
  return out;
}

/** Run DTW on projected sequences and return both cumulative cost and optimal warping path. */
function dtwWithPath(
  P1: readonly (readonly number[])[],
  P2: readonly (readonly number[])[],
  w: number,
  distFn: (a: readonly number[], b: readonly number[]) => number
): { distance: number; idx1: number[]; idx2: number[] } {
  const n = P1.length;
  const m = P2.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(Infinity)
  );
  const back: Int8Array[] = Array.from({ length: n + 1 }, () => new Int8Array(m + 1));
  dp[0][0] = 0;

  for (let i = 1; i <= n; i++) {
    const jStart = Math.max(1, i - w);
    const jEnd = Math.min(m, i + w);
    for (let j = jStart; j <= jEnd; j++) {
      const cost = distFn(P1[i - 1], P2[j - 1]);
      if (Number.isNaN(cost)) return { distance: NaN, idx1: [], idx2: [] };
      const diag = dp[i - 1][j - 1];
      const up = dp[i - 1][j];
      const left = dp[i][j - 1];
      let best = diag;
      let dir = 0; // 0 = diag, 1 = up, 2 = left
      if (up < best) {
        best = up;
        dir = 1;
      }
      if (left < best) {
        best = left;
        dir = 2;
      }
      dp[i][j] = cost + best;
      back[i][j] = dir;
    }
  }

  const idx1: number[] = [];
  const idx2: number[] = [];
  let ci = n;
  let cj = m;
  while (ci > 0 && cj > 0) {
    idx1.push(ci - 1);
    idx2.push(cj - 1);
    const dir = back[ci][cj];
    if (dir === 0) {
      ci--;
      cj--;
    } else if (dir === 1) {
      ci--;
    } else {
      cj--;
    }
  }
  idx1.reverse();
  idx2.reverse();
  return { distance: dp[n][m], idx1, idx2 };
}

/** Compute CCA spatial projections `(P1, P2)` for sequences `(X, Y)` aligned by `(idx1, idx2)`. */
function ccaProjectSequences(
  X: readonly (readonly number[])[],
  Y: readonly (readonly number[])[],
  idx1: readonly number[],
  idx2: readonly number[],
  dims: number,
  lambda: number
): { P1: number[][]; P2: number[][] } {
  const L = idx1.length;
  const d1 = X[0].length;
  const d2 = Y[0].length;
  const r = Math.min(dims, d1, d2);

  const mx = new Array<number>(d1).fill(0);
  const my = new Array<number>(d2).fill(0);
  for (let k = 0; k < L; k++) {
    const xk = X[idx1[k]];
    const yk = Y[idx2[k]];
    for (let a = 0; a < d1; a++) mx[a] += xk[a];
    for (let b = 0; b < d2; b++) my[b] += yk[b];
  }
  for (let a = 0; a < d1; a++) mx[a] /= L;
  for (let b = 0; b < d2; b++) my[b] /= L;

  const Sxx: number[][] = Array.from({ length: d1 }, (_, a) =>
    Array.from({ length: d1 }, (_, b) => (a === b ? lambda : 0))
  );
  const Syy: number[][] = Array.from({ length: d2 }, (_, a) =>
    Array.from({ length: d2 }, (_, b) => (a === b ? lambda : 0))
  );
  const Sxy: number[][] = Array.from({ length: d1 }, () => new Array<number>(d2).fill(0));
  for (let k = 0; k < L; k++) {
    const xk = X[idx1[k]];
    const yk = Y[idx2[k]];
    for (let a = 0; a < d1; a++) {
      const xa = xk[a] - mx[a];
      for (let b = 0; b < d1; b++) Sxx[a][b] += (xa * (xk[b] - mx[b])) / L;
      for (let b = 0; b < d2; b++) Sxy[a][b] += (xa * (yk[b] - my[b])) / L;
    }
    for (let a = 0; a < d2; a++) {
      const ya = yk[a] - my[a];
      for (let b = 0; b < d2; b++) Syy[a][b] += (ya * (yk[b] - my[b])) / L;
    }
  }

  const invSx = symInvSqrt(Sxx, 1e-15);
  const invSy = symInvSqrt(Syy, 1e-15);
  const M = matMul(matMul(invSx, Sxy), invSy); // d1 x d2

  // Thin SVD of M = U diag(s) V^T via eigendecomposition of the smaller Gram matrix
  const Ucols: number[][] = [];
  const Vcols: number[][] = [];
  if (d1 <= d2) {
    // M * M^T is d1 x d1
    const MMt: number[][] = Array.from({ length: d1 }, () => new Array<number>(d1).fill(0));
    for (let i = 0; i < d1; i++) {
      for (let j = 0; j < d1; j++) {
        let s = 0;
        for (let t = 0; t < d2; t++) s += M[i][t] * M[j][t];
        MMt[i][j] = s;
      }
    }
    const eig = symJacobiEigen(MMt);
    const order = Array.from({ length: d1 }, (_, i) => i).sort(
      (a, b) => eig.values[b] - eig.values[a]
    );
    for (let c = 0; c < r; c++) {
      const idx = order[c];
      const u = Array.from({ length: d1 }, (_, i) => eig.vectors[i][idx]);
      const sig = Math.sqrt(Math.max(0, eig.values[idx]));
      const v = new Array<number>(d2).fill(0);
      if (sig > 1e-12) {
        for (let j = 0; j < d2; j++) {
          let s = 0;
          for (let i = 0; i < d1; i++) s += M[i][j] * u[i];
          v[j] = s / sig;
        }
      } else if (c < d2) {
        v[c] = 1;
      }
      // Enforce canonical sign u^T M v >= 0
      let corr = 0;
      for (let i = 0; i < d1; i++) {
        for (let j = 0; j < d2; j++) corr += u[i] * M[i][j] * v[j];
      }
      if (corr < 0) {
        for (let i = 0; i < d1; i++) u[i] = -u[i];
      }
      Ucols.push(u);
      Vcols.push(v);
    }
  } else {
    // M^T * M is d2 x d2
    const MtM: number[][] = Array.from({ length: d2 }, () => new Array<number>(d2).fill(0));
    for (let i = 0; i < d2; i++) {
      for (let j = 0; j < d2; j++) {
        let s = 0;
        for (let t = 0; t < d1; t++) s += M[t][i] * M[t][j];
        MtM[i][j] = s;
      }
    }
    const eig = symJacobiEigen(MtM);
    const order = Array.from({ length: d2 }, (_, i) => i).sort(
      (a, b) => eig.values[b] - eig.values[a]
    );
    for (let c = 0; c < r; c++) {
      const idx = order[c];
      const v = Array.from({ length: d2 }, (_, i) => eig.vectors[i][idx]);
      const sig = Math.sqrt(Math.max(0, eig.values[idx]));
      const u = new Array<number>(d1).fill(0);
      if (sig > 1e-12) {
        for (let i = 0; i < d1; i++) {
          let s = 0;
          for (let j = 0; j < d2; j++) s += M[i][j] * v[j];
          u[i] = s / sig;
        }
      } else if (c < d1) {
        u[c] = 1;
      }
      let corr = 0;
      for (let i = 0; i < d1; i++) {
        for (let j = 0; j < d2; j++) corr += u[i] * M[i][j] * v[j];
      }
      if (corr < 0) {
        for (let j = 0; j < d2; j++) v[j] = -v[j];
      }
      Ucols.push(u);
      Vcols.push(v);
    }
  }

  // Projection matrices A = invSx * U (d1 x r), B = invSy * V (d2 x r)
  const Umat: number[][] = Array.from({ length: d1 }, (_, i) =>
    Array.from({ length: r }, (_, c) => Ucols[c][i])
  );
  const Vmat: number[][] = Array.from({ length: d2 }, (_, i) =>
    Array.from({ length: r }, (_, c) => Vcols[c][i])
  );
  const A = matMul(invSx, Umat);
  const B = matMul(invSy, Vmat);

  const P1 = X.map((row) => {
    const p = new Array<number>(r).fill(0);
    for (let c = 0; c < r; c++) {
      let s = 0;
      for (let a = 0; a < d1; a++) s += (row[a] - mx[a]) * A[a][c];
      p[c] = s;
    }
    return p;
  });
  const P2 = Y.map((row) => {
    const p = new Array<number>(r).fill(0);
    for (let c = 0; c < r; c++) {
      let s = 0;
      for (let b = 0; b < d2; b++) s += (row[b] - my[b]) * B[b][c];
      p[c] = s;
    }
    return p;
  });
  return { P1, P2 };
}

/**
 * Canonical time warping (CTW) distance matching Mathematica
 * `CanonicalWarpingDistance[s1, s2]`.
 *
 * Alternates canonical correlation analysis (CCA) spatial projections with
 * dynamic time warping (DTW) alignment (Zhou & De la Torre 2009), allowing
 * affine-invariant alignment even between sequences of different feature
 * dimensions `d1 != d2`.
 *
 * @param s1 - First 1-D scalar series or sequence of point vectors
 * @param s2 - Second 1-D scalar series or sequence of point vectors
 * @param opts - Optional `{ window?, maxIterations?, dimensionsToKeep?, lambda?, init?, distanceFunction? }`
 * @returns Converged canonical warping distance (`0` if both sequences are empty)
 */
export function canonicalWarpingDistance(
  s1: readonly (number | readonly number[])[] | Float64Array,
  s2: readonly (number | readonly number[])[] | Float64Array,
  opts?: CanonicalWarpingOptions
): number {
  const p1 = toSequenceMatrix('canonicalWarpingDistance', s1);
  const p2 = toSequenceMatrix('canonicalWarpingDistance', s2);
  if (p1.hasNaN || p2.hasNaN) return NaN;

  const X = p1.mat;
  const Y = p2.mat;
  const n = X.length;
  const m = Y.length;
  if (n === 0 && m === 0) return 0;
  if (n === 0 || m === 0) {
    throw new RangeError(
      'canonicalWarpingDistance: cannot align an empty sequence with a non-empty one'
    );
  }

  let w = Math.max(n, m);
  if (opts?.window !== undefined) {
    w = assertIntRange('canonicalWarpingDistance', 'window', opts.window, 0);
    w = Math.max(w, Math.abs(n - m));
  }
  const maxIter =
    opts?.maxIterations !== undefined
      ? assertIntRange('canonicalWarpingDistance', 'maxIterations', opts.maxIterations, 1, 500)
      : 20;
  const maxDim = Math.min(X[0].length, Y[0].length);
  const dims =
    opts?.dimensionsToKeep !== undefined
      ? assertIntRange(
          'canonicalWarpingDistance',
          'dimensionsToKeep',
          opts.dimensionsToKeep,
          1,
          maxDim
        )
      : maxDim;
  const lambda = opts?.lambda ?? 1e-9;
  if (typeof lambda !== 'number' || !Number.isFinite(lambda) || lambda <= 0) {
    throw new RangeError('canonicalWarpingDistance: lambda must be a finite positive number');
  }
  const distFn = opts?.distanceFunction ?? vecEuclidean;

  // Initial uniform correspondence (or caller-provided init)
  let idx1: number[];
  let idx2: number[];
  if (opts?.init !== undefined) {
    if (
      !Array.isArray(opts.init) ||
      opts.init.length !== 2 ||
      !Array.isArray(opts.init[0]) ||
      !Array.isArray(opts.init[1])
    ) {
      throw new TypeError(
        'canonicalWarpingDistance: init must be a pair of index arrays [idx1, idx2]'
      );
    }
    if (opts.init[0].length === 0 || opts.init[0].length !== opts.init[1].length) {
      throw new RangeError(
        'canonicalWarpingDistance: init index arrays must be non-empty and equal length'
      );
    }
    idx1 = opts.init[0].map((v) =>
      assertIntRange('canonicalWarpingDistance', 'init[0]', v, 0, n - 1)
    );
    idx2 = opts.init[1].map((v) =>
      assertIntRange('canonicalWarpingDistance', 'init[1]', v, 0, m - 1)
    );
  } else {
    const L = Math.max(n, m);
    idx1 = new Array<number>(L);
    idx2 = new Array<number>(L);
    for (let k = 0; k < L; k++) {
      idx1[k] = n === 1 ? 0 : Math.round((k * (n - 1)) / Math.max(1, L - 1));
      idx2[k] = m === 1 ? 0 : Math.round((k * (m - 1)) / Math.max(1, L - 1));
    }
  }

  let bestDist = Infinity;
  for (let iter = 0; iter < maxIter; iter++) {
    const { P1, P2 } = ccaProjectSequences(X, Y, idx1, idx2, dims, lambda);
    const res = dtwWithPath(P1, P2, w, distFn);
    if (Number.isNaN(res.distance)) return NaN;
    bestDist = res.distance;
    const same =
      res.idx1.length === idx1.length &&
      res.idx1.every((v, k) => v === idx1[k] && res.idx2[k] === idx2[k]);
    idx1 = res.idx1;
    idx2 = res.idx2;
    if (same) break;
  }
  return bestDist;
}

// =============================================================================
// Exact Distance Transform (Felzenszwalb-Huttenlocher O(n*m))
// =============================================================================

/** 1-D squared Euclidean distance transform in O(n) via lower envelope of parabolas. */
function edt1DSquared(f: Float64Array): Float64Array {
  const n = f.length;
  const v = new Int32Array(n);
  const z = new Float64Array(n + 1);
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;

  for (let q = 1; q < n; q++) {
    if (!Number.isFinite(f[q])) continue;
    let s = 0;
    while (k >= 0) {
      const vk = v[k];
      if (!Number.isFinite(f[vk])) {
        k--;
        continue;
      }
      s = (f[q] + q * q - (f[vk] + vk * vk)) / (2 * q - 2 * vk);
      if (s <= z[k]) k--;
      else break;
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }

  const out = new Float64Array(n);
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const vk = v[k];
    const dq = q - vk;
    out[q] = dq * dq + f[vk];
  }
  return out;
}

function to2DGrid(fn: string, data: unknown): number[][] {
  if (!Array.isArray(data)) throw new TypeError(`${fn}: expected a 1-D or 2-D numeric array`);
  if (data.length === 0) return [];
  const rows = data.length;
  const first = data[0];
  if (!Array.isArray(first)) throw new TypeError(`${fn}: expected a 2-D rectangular numeric array`);
  const cols = first.length;
  const out: number[][] = new Array(rows);
  for (let r = 0; r < rows; r++) {
    const row = data[r];
    if (!Array.isArray(row) || row.length !== cols) {
      throw new RangeError(`${fn}: 2-D array must be rectangular`);
    }
    const copy = new Array<number>(cols);
    for (let c = 0; c < cols; c++) {
      if (typeof row[c] !== 'number') {
        throw new TypeError(`${fn}: all elements must be numbers`);
      }
      copy[c] = row[c];
    }
    out[r] = copy;
  }
  return out;
}

function to1DArray(fn: string, data: unknown): number[] {
  if (data instanceof Float64Array) return Array.from(data);
  if (!Array.isArray(data)) throw new TypeError(`${fn}: expected a 1-D numeric array`);
  const out = new Array<number>(data.length);
  for (let i = 0; i < data.length; i++) {
    if (typeof data[i] !== 'number') throw new TypeError(`${fn}: all elements must be numbers`);
    out[i] = data[i];
  }
  return out;
}

/**
 * Exact distance transform matching Mathematica `DistanceTransform[image]`.
 *
 * Computes for each foreground (non-zero) entry the distance to the nearest
 * background (`0`) entry. Uses the exact linear-time Felzenszwalb-Huttenlocher
 * algorithm for `'euclidean'` (default), and exact two-pass dynamic programming
 * for `'manhattan'` and `'chessboard'`.
 *
 * @param data - 1-D binary/numeric array or 2-D rectangular matrix
 * @param metric - Distance metric: `'euclidean'` (default), `'manhattan'`, or `'chessboard'`
 * @returns Distance array of the same shape as `data`
 */
export function distanceTransform(
  data: readonly number[] | Float64Array,
  metric?: DistanceTransformMetric
): number[];
export function distanceTransform(
  data: readonly (readonly number[])[],
  metric?: DistanceTransformMetric
): number[][];
export function distanceTransform(
  data: readonly number[] | Float64Array | readonly (readonly number[])[],
  metric: DistanceTransformMetric = 'euclidean'
): number[] | number[][] {
  if (metric !== 'euclidean' && metric !== 'manhattan' && metric !== 'chessboard') {
    throw new RangeError(
      `distanceTransform: metric must be 'euclidean', 'manhattan', or 'chessboard'`
    );
  }
  const is2D = Array.isArray(data) && data.length > 0 && Array.isArray(data[0]);
  if (!is2D) {
    const x = to1DArray('distanceTransform', data);
    const n = x.length;
    if (n === 0) return [];
    const dist = new Array<number>(n).fill(Infinity);
    for (let i = 0; i < n; i++) {
      if (x[i] === 0) dist[i] = 0;
      else if (i > 0) dist[i] = Math.min(dist[i], dist[i - 1] + 1);
    }
    for (let i = n - 2; i >= 0; i--) {
      dist[i] = Math.min(dist[i], dist[i + 1] + 1);
    }
    return dist;
  }

  const grid = to2DGrid('distanceTransform', data);
  const rows = grid.length;
  const cols = grid[0].length;
  if (cols === 0) return grid.map(() => []);

  if (metric === 'euclidean') {
    const tmp: Float64Array[] = Array.from({ length: rows }, () => new Float64Array(cols));
    // Transform along columns first
    const colBuf = new Float64Array(rows);
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) colBuf[r] = grid[r][c] === 0 ? 0 : Infinity;
      const dCol = edt1DSquared(colBuf);
      for (let r = 0; r < rows; r++) tmp[r][c] = dCol[r];
    }
    // Transform along rows and take square root
    const out: number[][] = new Array(rows);
    for (let r = 0; r < rows; r++) {
      const dRow = edt1DSquared(tmp[r]);
      const rowOut = new Array<number>(cols);
      for (let c = 0; c < cols; c++) rowOut[c] = Math.sqrt(dRow[c]);
      out[r] = rowOut;
    }
    return out;
  }

  // Exact two-pass DP for Manhattan (L1) and Chessboard (L∞)
  const out: number[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => (grid[r][c] === 0 ? 0 : Infinity))
  );
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (out[r][c] === 0) continue;
      let best = out[r][c];
      if (r > 0) best = Math.min(best, out[r - 1][c] + 1);
      if (c > 0) best = Math.min(best, out[r][c - 1] + 1);
      if (metric === 'chessboard') {
        if (r > 0 && c > 0) best = Math.min(best, out[r - 1][c - 1] + 1);
        if (r > 0 && c + 1 < cols) best = Math.min(best, out[r - 1][c + 1] + 1);
      }
      out[r][c] = best;
    }
  }
  for (let r = rows - 1; r >= 0; r--) {
    for (let c = cols - 1; c >= 0; c--) {
      if (out[r][c] === 0) continue;
      let best = out[r][c];
      if (r + 1 < rows) best = Math.min(best, out[r + 1][c] + 1);
      if (c + 1 < cols) best = Math.min(best, out[r][c + 1] + 1);
      if (metric === 'chessboard') {
        if (r + 1 < rows && c + 1 < cols) best = Math.min(best, out[r + 1][c + 1] + 1);
        if (r + 1 < rows && c > 0) best = Math.min(best, out[r + 1][c - 1] + 1);
      }
      out[r][c] = best;
    }
  }
  return out;
}

// =============================================================================
// Morphological Geodesic Reconstruction (Dilation, Erosion, Opening, Closing)
// =============================================================================

function geodesicReconstruct1D(
  marker: readonly number[],
  mask: readonly number[],
  dilate: boolean,
  maxIter: number
): number[] {
  const n = marker.length;
  if (n !== mask.length) {
    throw new RangeError('geodesic reconstruction: marker and mask must have identical lengths');
  }
  if (n === 0) return [];
  const cur = marker.map((v, i) => (dilate ? Math.min(v, mask[i]) : Math.max(v, mask[i])));
  const next = new Array<number>(n);

  if (!Number.isFinite(maxIter)) {
    // Fast forward + backward raster scan to idempotence
    let changed = true;
    const cap = Math.max(2 * n + 4, 64);
    for (let it = 0; it < cap && changed; it++) {
      changed = false;
      for (let i = 0; i < n; i++) {
        let val = cur[i];
        if (i > 0) val = dilate ? Math.max(val, cur[i - 1]) : Math.min(val, cur[i - 1]);
        if (i + 1 < n) val = dilate ? Math.max(val, cur[i + 1]) : Math.min(val, cur[i + 1]);
        const clamped = dilate ? Math.min(val, mask[i]) : Math.max(val, mask[i]);
        if (clamped !== cur[i]) {
          cur[i] = clamped;
          changed = true;
        }
      }
      for (let i = n - 1; i >= 0; i--) {
        let val = cur[i];
        if (i > 0) val = dilate ? Math.max(val, cur[i - 1]) : Math.min(val, cur[i - 1]);
        if (i + 1 < n) val = dilate ? Math.max(val, cur[i + 1]) : Math.min(val, cur[i + 1]);
        const clamped = dilate ? Math.min(val, mask[i]) : Math.max(val, mask[i]);
        if (clamped !== cur[i]) {
          cur[i] = clamped;
          changed = true;
        }
      }
    }
    return cur;
  }

  for (let it = 0; it < maxIter; it++) {
    let changed = false;
    for (let i = 0; i < n; i++) {
      let val = cur[i];
      if (i > 0) val = dilate ? Math.max(val, cur[i - 1]) : Math.min(val, cur[i - 1]);
      if (i + 1 < n) val = dilate ? Math.max(val, cur[i + 1]) : Math.min(val, cur[i + 1]);
      next[i] = dilate ? Math.min(val, mask[i]) : Math.max(val, mask[i]);
      if (next[i] !== cur[i]) changed = true;
    }
    for (let i = 0; i < n; i++) cur[i] = next[i];
    if (!changed) break;
  }
  return cur;
}

function geodesicReconstruct2D(
  marker: readonly (readonly number[])[],
  mask: readonly (readonly number[])[],
  dilate: boolean,
  maxIter: number,
  cornerNeighbors: boolean
): number[][] {
  const rows = marker.length;
  if (rows !== mask.length) {
    throw new RangeError('geodesic reconstruction: marker and mask must have identical shapes');
  }
  if (rows === 0) return [];
  const cols = marker[0].length;
  if (cols !== mask[0].length) {
    throw new RangeError('geodesic reconstruction: marker and mask must have identical shapes');
  }
  const cur: number[][] = marker.map((row, r) =>
    row.map((v, c) => (dilate ? Math.min(v, mask[r][c]) : Math.max(v, mask[r][c])))
  );
  const dirs: readonly (readonly [number, number])[] = cornerNeighbors
    ? [
        [-1, -1],
        [-1, 0],
        [-1, 1],
        [0, -1],
        [0, 1],
        [1, -1],
        [1, 0],
        [1, 1],
      ]
    : [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];

  if (!Number.isFinite(maxIter)) {
    const fwdDirs = dirs.filter(([dr, dc]) => dr < 0 || (dr === 0 && dc < 0));
    const bwdDirs = dirs.filter(([dr, dc]) => dr > 0 || (dr === 0 && dc > 0));
    let changed = true;
    const cap = Math.min(4000, rows * cols + 8);
    for (let it = 0; it < cap && changed; it++) {
      changed = false;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          let val = cur[r][c];
          for (const [dr, dc] of fwdDirs) {
            const rr = r + dr;
            const cc = c + dc;
            if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) {
              val = dilate ? Math.max(val, cur[rr][cc]) : Math.min(val, cur[rr][cc]);
            }
          }
          const clamped = dilate ? Math.min(val, mask[r][c]) : Math.max(val, mask[r][c]);
          if (clamped !== cur[r][c]) {
            cur[r][c] = clamped;
            changed = true;
          }
        }
      }
      for (let r = rows - 1; r >= 0; r--) {
        for (let c = cols - 1; c >= 0; c--) {
          let val = cur[r][c];
          for (const [dr, dc] of bwdDirs) {
            const rr = r + dr;
            const cc = c + dc;
            if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) {
              val = dilate ? Math.max(val, cur[rr][cc]) : Math.min(val, cur[rr][cc]);
            }
          }
          const clamped = dilate ? Math.min(val, mask[r][c]) : Math.max(val, mask[r][c]);
          if (clamped !== cur[r][c]) {
            cur[r][c] = clamped;
            changed = true;
          }
        }
      }
    }
    return cur;
  }

  for (let it = 0; it < maxIter; it++) {
    const next: number[][] = Array.from({ length: rows }, () => new Array<number>(cols));
    let changed = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let val = cur[r][c];
        for (const [dr, dc] of dirs) {
          const rr = r + dr;
          const cc = c + dc;
          if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) {
            val = dilate ? Math.max(val, cur[rr][cc]) : Math.min(val, cur[rr][cc]);
          }
        }
        next[r][c] = dilate ? Math.min(val, mask[r][c]) : Math.max(val, mask[r][c]);
        if (next[r][c] !== cur[r][c]) changed = true;
      }
    }
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) cur[r][c] = next[r][c];
    }
    if (!changed) break;
  }
  return cur;
}

function parseMorphIter(
  fn: string,
  opts?: GeodesicMorphologyOptions
): { maxIter: number; corner: boolean } {
  const maxIter = opts?.iterations ?? Infinity;
  if (
    typeof maxIter !== 'number' ||
    (maxIter !== Infinity && (!Number.isInteger(maxIter) || maxIter < 0))
  ) {
    throw new RangeError(`${fn}: iterations must be a non-negative integer or Infinity`);
  }
  return { maxIter, corner: opts?.cornerNeighbors ?? true };
}

/**
 * Geodesic dilation (morphological reconstruction by dilation) matching
 * Mathematica `GeodesicDilation[marker, mask]`.
 *
 * @param marker - 1-D or 2-D marker array
 * @param mask - 1-D or 2-D upper-bound mask array of the same shape
 * @param opts - Optional `{ iterations?, cornerNeighbors? }`
 * @returns Geodesically dilated array matching input shape
 */
export function geodesicDilation(
  marker: readonly number[] | Float64Array,
  mask: readonly number[] | Float64Array,
  opts?: GeodesicMorphologyOptions
): number[];
export function geodesicDilation(
  marker: readonly (readonly number[])[],
  mask: readonly (readonly number[])[],
  opts?: GeodesicMorphologyOptions
): number[][];
export function geodesicDilation(
  marker: readonly number[] | Float64Array | readonly (readonly number[])[],
  mask: readonly number[] | Float64Array | readonly (readonly number[])[],
  opts?: GeodesicMorphologyOptions
): number[] | number[][] {
  const { maxIter, corner } = parseMorphIter('geodesicDilation', opts);
  const is2D = Array.isArray(marker) && marker.length > 0 && Array.isArray(marker[0]);
  if (is2D) {
    return geodesicReconstruct2D(
      to2DGrid('geodesicDilation', marker),
      to2DGrid('geodesicDilation', mask),
      true,
      maxIter,
      corner
    );
  }
  return geodesicReconstruct1D(
    to1DArray('geodesicDilation', marker),
    to1DArray('geodesicDilation', mask),
    true,
    maxIter
  );
}

/**
 * Geodesic erosion (morphological reconstruction by erosion) matching
 * Mathematica `GeodesicErosion[marker, mask]`.
 *
 * @param marker - 1-D or 2-D marker array
 * @param mask - 1-D or 2-D lower-bound mask array of the same shape
 * @param opts - Optional `{ iterations?, cornerNeighbors? }`
 * @returns Geodesically eroded array matching input shape
 */
export function geodesicErosion(
  marker: readonly number[] | Float64Array,
  mask: readonly number[] | Float64Array,
  opts?: GeodesicMorphologyOptions
): number[];
export function geodesicErosion(
  marker: readonly (readonly number[])[],
  mask: readonly (readonly number[])[],
  opts?: GeodesicMorphologyOptions
): number[][];
export function geodesicErosion(
  marker: readonly number[] | Float64Array | readonly (readonly number[])[],
  mask: readonly number[] | Float64Array | readonly (readonly number[])[],
  opts?: GeodesicMorphologyOptions
): number[] | number[][] {
  const { maxIter, corner } = parseMorphIter('geodesicErosion', opts);
  const is2D = Array.isArray(marker) && marker.length > 0 && Array.isArray(marker[0]);
  if (is2D) {
    return geodesicReconstruct2D(
      to2DGrid('geodesicErosion', marker),
      to2DGrid('geodesicErosion', mask),
      false,
      maxIter,
      corner
    );
  }
  return geodesicReconstruct1D(
    to1DArray('geodesicErosion', marker),
    to1DArray('geodesicErosion', mask),
    false,
    maxIter
  );
}

function morphFilter1D(x: readonly number[], r: number, dilate: boolean): number[] {
  const n = x.length;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let best = x[i];
    const lo = Math.max(0, i - r);
    const hi = Math.min(n - 1, i + r);
    for (let j = lo; j <= hi; j++) {
      best = dilate ? Math.max(best, x[j]) : Math.min(best, x[j]);
    }
    out[i] = best;
  }
  return out;
}

function morphFilter2D(
  grid: readonly (readonly number[])[],
  r: number,
  dilate: boolean
): number[][] {
  const rows = grid.length;
  const cols = rows > 0 ? grid[0].length : 0;
  const out: number[][] = Array.from({ length: rows }, () => new Array<number>(cols));
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      let best = grid[row][col];
      const r0 = Math.max(0, row - r);
      const r1 = Math.min(rows - 1, row + r);
      const c0 = Math.max(0, col - r);
      const c1 = Math.min(cols - 1, col + r);
      for (let rr = r0; rr <= r1; rr++) {
        for (let cc = c0; cc <= c1; cc++) {
          best = dilate ? Math.max(best, grid[rr][cc]) : Math.min(best, grid[rr][cc]);
        }
      }
      out[row][col] = best;
    }
  }
  return out;
}

/**
 * Opening by morphological reconstruction matching Mathematica `GeodesicOpening[data, r]`.
 *
 * Erodes `data` by a box structuring element of radius `r`, then reconstructs by
 * geodesic dilation under `data`.
 *
 * @param data - 1-D or 2-D numeric array
 * @param radius - Non-negative integer structuring-element radius (default `1`)
 * @param opts - Optional {@link GeodesicMorphologyOptions}
 * @returns Opened array of the same shape as `data`
 */
export function geodesicOpening(
  data: readonly number[] | Float64Array,
  radius?: number,
  opts?: GeodesicMorphologyOptions
): number[];
export function geodesicOpening(
  data: readonly (readonly number[])[],
  radius?: number,
  opts?: GeodesicMorphologyOptions
): number[][];
export function geodesicOpening(
  data: readonly number[] | Float64Array | readonly (readonly number[])[],
  radius: number = 1,
  opts?: GeodesicMorphologyOptions
): number[] | number[][] {
  const r = assertIntRange('geodesicOpening', 'radius', radius, 0);
  const { maxIter, corner } = parseMorphIter('geodesicOpening', opts);
  const is2D = Array.isArray(data) && data.length > 0 && Array.isArray(data[0]);
  if (is2D) {
    const g = to2DGrid('geodesicOpening', data);
    if (r === 0) return g;
    const eroded = morphFilter2D(g, r, false);
    return geodesicReconstruct2D(eroded, g, true, maxIter, corner);
  }
  const x = to1DArray('geodesicOpening', data);
  if (r === 0) return x;
  const eroded = morphFilter1D(x, r, false);
  return geodesicReconstruct1D(eroded, x, true, maxIter);
}

/**
 * Closing by morphological reconstruction matching Mathematica `GeodesicClosing[data, r]`.
 *
 * Dilates `data` by a box structuring element of radius `r`, then reconstructs by
 * geodesic erosion above `data`.
 *
 * @param data - 1-D or 2-D numeric array
 * @param radius - Non-negative integer structuring-element radius (default `1`)
 * @param opts - Optional {@link GeodesicMorphologyOptions}
 * @returns Closed array of the same shape as `data`
 */
export function geodesicClosing(
  data: readonly number[] | Float64Array,
  radius?: number,
  opts?: GeodesicMorphologyOptions
): number[];
export function geodesicClosing(
  data: readonly (readonly number[])[],
  radius?: number,
  opts?: GeodesicMorphologyOptions
): number[][];
export function geodesicClosing(
  data: readonly number[] | Float64Array | readonly (readonly number[])[],
  radius: number = 1,
  opts?: GeodesicMorphologyOptions
): number[] | number[][] {
  const r = assertIntRange('geodesicClosing', 'radius', radius, 0);
  const { maxIter, corner } = parseMorphIter('geodesicClosing', opts);
  const is2D = Array.isArray(data) && data.length > 0 && Array.isArray(data[0]);
  if (is2D) {
    const g = to2DGrid('geodesicClosing', data);
    if (r === 0) return g;
    const dilated = morphFilter2D(g, r, true);
    return geodesicReconstruct2D(dilated, g, false, maxIter, corner);
  }
  const x = to1DArray('geodesicClosing', data);
  if (r === 0) return x;
  const dilated = morphFilter1D(x, r, true);
  return geodesicReconstruct1D(dilated, x, false, maxIter);
}

// =============================================================================
// Geometric Mean Filter (Mathematica GeometricMeanFilter)
// =============================================================================

function windowGeomMean(values: readonly number[]): number {
  const m = values.length;
  if (m === 0) return NaN;
  let hasZero = false;
  let logSum = 0;
  for (let i = 0; i < m; i++) {
    const v = values[i];
    if (Number.isNaN(v)) return NaN;
    if (v < 0) return NaN;
    if (v === 0) {
      hasZero = true;
    } else {
      logSum += Math.log(v);
    }
  }
  return hasZero ? 0 : Math.exp(logSum / m);
}

/**
 * Neighborhood geometric-mean filter matching Mathematica `GeometricMeanFilter[data, r]`.
 *
 * Replaces each entry in a 1-D vector or 2-D matrix with the geometric mean of
 * its truncated radius-`r` neighborhood (`[max(0, i-r) .. min(n-1, i+r)]`).
 *
 * @param data - 1-D or 2-D non-negative numeric array
 * @param radius - Non-negative integer neighborhood radius (default `1`)
 * @returns Filtered array of the same shape as `data`
 */
export function geometricMeanFilter(
  data: readonly number[] | Float64Array,
  radius?: number
): number[];
export function geometricMeanFilter(
  data: readonly (readonly number[])[],
  radius?: number
): number[][];
export function geometricMeanFilter(
  data: readonly number[] | Float64Array | readonly (readonly number[])[],
  radius: number = 1
): number[] | number[][] {
  const r = assertIntRange('geometricMeanFilter', 'radius', radius, 0);
  const is2D = Array.isArray(data) && data.length > 0 && Array.isArray(data[0]);
  if (is2D) {
    const grid = to2DGrid('geometricMeanFilter', data);
    const rows = grid.length;
    const cols = rows > 0 ? grid[0].length : 0;
    const out: number[][] = Array.from({ length: rows }, () => new Array<number>(cols));
    for (let row = 0; row < rows; row++) {
      const r0 = Math.max(0, row - r);
      const r1 = Math.min(rows - 1, row + r);
      for (let col = 0; col < cols; col++) {
        const c0 = Math.max(0, col - r);
        const c1 = Math.min(cols - 1, col + r);
        const vals: number[] = [];
        for (let rr = r0; rr <= r1; rr++) {
          for (let cc = c0; cc <= c1; cc++) {
            vals.push(grid[rr][cc]);
          }
        }
        out[row][col] = windowGeomMean(vals);
      }
    }
    return out;
  }

  const x = to1DArray('geometricMeanFilter', data);
  const n = x.length;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const lo = Math.max(0, i - r);
    const hi = Math.min(n - 1, i + r);
    const vals: number[] = [];
    for (let j = lo; j <= hi; j++) vals.push(x[j]);
    out[i] = windowGeomMean(vals);
  }
  return out;
}
