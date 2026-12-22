/**
 * SciPy-compatible `KDTree` and `cKDTree` spatial index classes supporting
 * Minkowski `p`-norm (`1 <= p <= Infinity`) queries:
 * `query`, `query_ball_point`, `query_ball_tree`, `query_pairs`,
 * `count_neighbors`, and `sparse_distance_matrix`.
 *
 * @packageDocumentation
 */

import { nativeMatrixRows, type NativeMatrixInput } from '../native-matrix-rows.js';

/** Options accepted by {@link KDTree.query}. */
export interface KDTreeQueryOptions {
  /** Number of nearest neighbors to return (default `1`). */
  k?: number;
  /** Minkowski `p`-norm (`1 <= p <= Infinity`, default `2`). */
  p?: number;
  /** Return only neighbors with distance strictly less than this bound (default `Infinity`). */
  distance_upper_bound?: number;
}

/** Single-point result for {@link KDTree.query} when `k = 1`. */
export interface KDTreeSingleResult {
  /** Distance to nearest neighbor (`Infinity` if none within bound). */
  distance: number;
  /** Index into `tree.data` (`tree.n` if none within bound). */
  index: number;
}

/** Single-point result for {@link KDTree.query} when `k > 1`, or batch for `k = 1`. */
export interface KDTreeVectorResult {
  /** Distances sorted ascending (`Infinity` for missing slots). */
  distances: number[];
  /** Indices into `tree.data` (`tree.n` for missing slots). */
  indices: number[];
}

/** Batch result for {@link KDTree.query} when querying multiple points with `k > 1`. */
export interface KDTreeBatchResult {
  /** Per-query distances sorted ascending. */
  distances: number[][];
  /** Per-query indices into `tree.data`. */
  indices: number[][];
}

/** Sparse distance matrix returned by {@link KDTree.sparse_distance_matrix}. */
export interface SparseDistanceMatrix {
  /** Matrix dimensions `[this.n, other.n]`. */
  shape: [number, number];
  /** Non-zero / within-threshold `(row, col, distance)` triples sorted lexicographically. */
  entries: [number, number, number][];
  /** Materializes the full dense `m x n` distance matrix (entries outside threshold are `0`). */
  toDense(): number[][];
}

interface KDLeafNode {
  readonly isLeaf: true;
  readonly indices: number[];
  readonly min: number[];
  readonly max: number[];
}

interface KDInnerNode {
  readonly isLeaf: false;
  readonly axis: number;
  readonly split: number;
  readonly left: KDNode;
  readonly right: KDNode;
  readonly min: number[];
  readonly max: number[];
  readonly count: number;
}

type KDNode = KDLeafNode | KDInnerNode;

function validateP(p: number, fn: string): void {
  if (typeof p !== 'number' || Number.isNaN(p) || p < 1) {
    throw new RangeError(`${fn}: Minkowski p must satisfy p >= 1 (got ${String(p)})`);
  }
}

function minkowskiDist(a: readonly number[], b: readonly number[], p: number): number {
  const d = a.length;
  if (p === 2) {
    let s = 0;
    for (let i = 0; i < d; i++) {
      const diff = a[i]! - b[i]!;
      s += diff * diff;
    }
    return Math.sqrt(s);
  }
  if (p === 1) {
    let s = 0;
    for (let i = 0; i < d; i++) s += Math.abs(a[i]! - b[i]!);
    return s;
  }
  if (p === Infinity) {
    let m = 0;
    for (let i = 0; i < d; i++) {
      const ad = Math.abs(a[i]! - b[i]!);
      if (ad > m) m = ad;
    }
    return m;
  }
  let s = 0;
  for (let i = 0; i < d; i++) s += Math.pow(Math.abs(a[i]! - b[i]!), p);
  return Math.pow(s, 1 / p);
}

function minDistPointBox(
  pt: readonly number[],
  boxMin: readonly number[],
  boxMax: readonly number[],
  p: number
): number {
  const d = pt.length;
  if (p === 2) {
    let s = 0;
    for (let i = 0; i < d; i++) {
      const x = pt[i]!;
      const lo = boxMin[i]!;
      const hi = boxMax[i]!;
      const delta = x < lo ? lo - x : x > hi ? x - hi : 0;
      s += delta * delta;
    }
    return Math.sqrt(s);
  }
  if (p === 1) {
    let s = 0;
    for (let i = 0; i < d; i++) {
      const x = pt[i]!;
      const lo = boxMin[i]!;
      const hi = boxMax[i]!;
      s += x < lo ? lo - x : x > hi ? x - hi : 0;
    }
    return s;
  }
  if (p === Infinity) {
    let m = 0;
    for (let i = 0; i < d; i++) {
      const x = pt[i]!;
      const lo = boxMin[i]!;
      const hi = boxMax[i]!;
      const delta = x < lo ? lo - x : x > hi ? x - hi : 0;
      if (delta > m) m = delta;
    }
    return m;
  }
  let s = 0;
  for (let i = 0; i < d; i++) {
    const x = pt[i]!;
    const lo = boxMin[i]!;
    const hi = boxMax[i]!;
    const delta = x < lo ? lo - x : x > hi ? x - hi : 0;
    if (delta > 0) s += Math.pow(delta, p);
  }
  return Math.pow(s, 1 / p);
}

function minMaxDistBoxes(
  minA: readonly number[],
  maxA: readonly number[],
  minB: readonly number[],
  maxB: readonly number[],
  p: number
): { minDist: number; maxDist: number } {
  const d = minA.length;
  if (p === 2) {
    let sMin = 0;
    let sMax = 0;
    for (let i = 0; i < d; i++) {
      const lo = Math.max(0, minA[i]! - maxB[i]!, minB[i]! - maxA[i]!);
      const hi = Math.max(Math.abs(maxA[i]! - minB[i]!), Math.abs(maxB[i]! - minA[i]!));
      sMin += lo * lo;
      sMax += hi * hi;
    }
    return { minDist: Math.sqrt(sMin), maxDist: Math.sqrt(sMax) };
  }
  if (p === 1) {
    let sMin = 0;
    let sMax = 0;
    for (let i = 0; i < d; i++) {
      sMin += Math.max(0, minA[i]! - maxB[i]!, minB[i]! - maxA[i]!);
      sMax += Math.max(Math.abs(maxA[i]! - minB[i]!), Math.abs(maxB[i]! - minA[i]!));
    }
    return { minDist: sMin, maxDist: sMax };
  }
  if (p === Infinity) {
    let mMin = 0;
    let mMax = 0;
    for (let i = 0; i < d; i++) {
      const lo = Math.max(0, minA[i]! - maxB[i]!, minB[i]! - maxA[i]!);
      const hi = Math.max(Math.abs(maxA[i]! - minB[i]!), Math.abs(maxB[i]! - minA[i]!));
      if (lo > mMin) mMin = lo;
      if (hi > mMax) mMax = hi;
    }
    return { minDist: mMin, maxDist: mMax };
  }
  let sMin = 0;
  let sMax = 0;
  for (let i = 0; i < d; i++) {
    const lo = Math.max(0, minA[i]! - maxB[i]!, minB[i]! - maxA[i]!);
    const hi = Math.max(Math.abs(maxA[i]! - minB[i]!), Math.abs(maxB[i]! - minA[i]!));
    if (lo > 0) sMin += Math.pow(lo, p);
    if (hi > 0) sMax += Math.pow(hi, p);
  }
  return { minDist: Math.pow(sMin, 1 / p), maxDist: Math.pow(sMax, 1 / p) };
}

function nodeCount(node: KDNode): number {
  return node.isLeaf ? node.indices.length : node.count;
}

function computeBox(
  data: readonly (readonly number[])[],
  indices: readonly number[],
  m: number
): { min: number[]; max: number[] } {
  const first = data[indices[0]!]!;
  const min = first.slice();
  const max = first.slice();
  for (let k = 1; k < indices.length; k++) {
    const pt = data[indices[k]!]!;
    for (let j = 0; j < m; j++) {
      if (pt[j]! < min[j]!) min[j] = pt[j]!;
      if (pt[j]! > max[j]!) max[j] = pt[j]!;
    }
  }
  return { min, max };
}

function buildTree(
  data: readonly (readonly number[])[],
  indices: number[],
  m: number,
  leafsize: number
): KDNode {
  const { min, max } = computeBox(data, indices, m);
  if (indices.length <= leafsize) {
    return { isLeaf: true, indices: indices.slice(), min, max };
  }

  // Split along the widest bounding-box axis at the median index.
  let axis = 0;
  let bestSpan = max[0]! - min[0]!;
  for (let j = 1; j < m; j++) {
    const span = max[j]! - min[j]!;
    if (span > bestSpan) {
      bestSpan = span;
      axis = j;
    }
  }
  if (bestSpan === 0) {
    return { isLeaf: true, indices: indices.slice(), min, max };
  }

  const sorted = indices.slice().sort((a, b) => data[a]![axis]! - data[b]![axis]!);
  const mid = Math.floor(sorted.length / 2);
  const split = data[sorted[mid]!]![axis]!;
  const left = buildTree(data, sorted.slice(0, mid), m, leafsize);
  const right = buildTree(data, sorted.slice(mid), m, leafsize);
  return {
    isLeaf: false,
    axis,
    split,
    left,
    right,
    min,
    max,
    count: sorted.length,
  };
}

function isNestedPointArray(
  x: readonly number[] | readonly (readonly number[])[]
): x is readonly (readonly number[])[] {
  return x.length > 0 && Array.isArray(x[0]);
}

/**
 * Spatial k-d tree mirroring `scipy.spatial.KDTree`.
 *
 * Builds the tree once and answers repeated nearest-neighbor, radius-ball,
 * pair, count, and sparse distance-matrix queries under any Minkowski `p`-norm.
 *
 * @example
 * const tree = new KDTree([[0, 0], [1, 0], [0, 1], [1, 1]]);
 * tree.query([0.1, 0.1]); // { distance: Math.SQRT2 * 0.1, index: 0 }
 */
export class KDTree {
  /** Stored `n x m` point coordinates. */
  public readonly data: number[][];
  /** Number of points in the tree. */
  public readonly n: number;
  /** Dimensionality of each point. */
  public readonly m: number;
  /** Maximum points per leaf node. */
  public readonly leafsize: number;
  /** Per-dimension minimum coordinate across `data`. */
  public readonly mins: number[];
  /** Per-dimension maximum coordinate across `data`. */
  public readonly maxes: number[];

  private readonly root: KDNode | null;

  constructor(dataInput: NativeMatrixInput<number[][]>, leafsize = 10) {
    if (!Number.isInteger(leafsize) || leafsize < 1) {
      throw new RangeError('KDTree: leafsize must be a positive integer');
    }
    const raw = nativeMatrixRows(dataInput);
    if (!Array.isArray(raw)) {
      throw new TypeError('KDTree: data must be a 2-D array of finite numbers');
    }
    if (raw.length === 0) {
      this.data = [];
      this.n = 0;
      this.m = 0;
      this.leafsize = leafsize;
      this.mins = [];
      this.maxes = [];
      this.root = null;
      return;
    }
    const first = raw[0];
    if (!Array.isArray(first) || first.length === 0) {
      throw new TypeError('KDTree: every point must be a non-empty numeric array');
    }
    const m = first.length;
    const pts: number[][] = new Array<number[]>(raw.length);
    for (let i = 0; i < raw.length; i++) {
      const row = raw[i];
      if (!Array.isArray(row) || row.length !== m) {
        throw new TypeError(`KDTree: every point must have length ${m}`);
      }
      const copy = new Array<number>(m);
      for (let j = 0; j < m; j++) {
        const v = row[j];
        if (typeof v !== 'number' || !Number.isFinite(v)) {
          throw new RangeError('KDTree: all coordinates must be finite numbers');
        }
        copy[j] = v;
      }
      pts[i] = copy;
    }

    this.data = pts;
    this.n = pts.length;
    this.m = m;
    this.leafsize = leafsize;

    const allIdx = Array.from({ length: this.n }, (_, i) => i);
    const root = buildTree(pts, allIdx, m, leafsize);
    this.root = root;
    this.mins = root.min.slice();
    this.maxes = root.max.slice();
  }

  /**
   * Queries the `k` nearest neighbors to one point or a batch of points.
   *
   * Supports both positional arguments `query(x, k, p, distance_upper_bound)`
   * and an options object `query(x, { k, p, distance_upper_bound })`.
   * Missing neighbors beyond `distance_upper_bound` receive distance `Infinity`
   * and index `this.n` (matching SciPy).
   *
   * @param x - Single point `number[]` or batch of points `number[][]`.
   * @param kOrOptions - Neighbor count `k` or options object.
   * @param p - Minkowski norm order (`1 <= p <= Infinity`, default `2`).
   * @param distanceUpperBound - Strict upper distance cutoff (default `Infinity`).
   * @returns Nearest neighbor distance(s) and index/indices.
   */
  public query(
    x: readonly number[] | readonly (readonly number[])[],
    kOrOptions: number | KDTreeQueryOptions = 1,
    p = 2,
    distanceUpperBound = Infinity
  ): KDTreeSingleResult | KDTreeVectorResult | KDTreeBatchResult {
    let k = 1;
    let pNorm = p;
    let upper = distanceUpperBound;
    if (typeof kOrOptions === 'object' && kOrOptions !== null) {
      k = kOrOptions.k ?? 1;
      pNorm = kOrOptions.p ?? 2;
      upper = kOrOptions.distance_upper_bound ?? Infinity;
    } else {
      k = kOrOptions;
    }
    if (!Number.isInteger(k) || k < 1) {
      throw new RangeError(`KDTree.query: k must be a positive integer (got ${String(k)})`);
    }
    validateP(pNorm, 'KDTree.query');
    if (typeof upper !== 'number' || Number.isNaN(upper)) {
      throw new RangeError('KDTree.query: distance_upper_bound must not be NaN');
    }
    if (!Array.isArray(x)) {
      throw new TypeError('KDTree.query: x must be a point or array of points');
    }

    if (isNestedPointArray(x)) {
      if (k === 1) {
        const distances: number[] = new Array<number>(x.length);
        const indices: number[] = new Array<number>(x.length);
        for (let i = 0; i < x.length; i++) {
          const res = this.querySingleK(x[i]!, 1, pNorm, upper);
          distances[i] = res.distances[0]!;
          indices[i] = res.indices[0]!;
        }
        return { distances, indices };
      }
      const distances: number[][] = new Array<number[]>(x.length);
      const indices: number[][] = new Array<number[]>(x.length);
      for (let i = 0; i < x.length; i++) {
        const res = this.querySingleK(x[i]!, k, pNorm, upper);
        distances[i] = res.distances;
        indices[i] = res.indices;
      }
      return { distances, indices };
    }

    const res = this.querySingleK(x, k, pNorm, upper);
    if (k === 1) {
      return { distance: res.distances[0]!, index: res.indices[0]! };
    }
    return res;
  }

  private querySingleK(
    pt: readonly number[],
    k: number,
    p: number,
    upper: number
  ): KDTreeVectorResult {
    if (this.n === 0 || this.root === null) {
      return {
        distances: new Array<number>(k).fill(Infinity),
        indices: new Array<number>(k).fill(this.n),
      };
    }
    if (pt.length !== this.m) {
      throw new RangeError(`KDTree.query: expected point of length ${this.m}, got ${pt.length}`);
    }
    for (let j = 0; j < this.m; j++) {
      if (Number.isNaN(pt[j]!)) {
        return {
          distances: new Array<number>(k).fill(NaN),
          indices: new Array<number>(k).fill(this.n),
        };
      }
    }

    // Sorted best list of up to k entries: (dist ascending, index ascending on tie).
    const bestD: number[] = [];
    const bestI: number[] = [];

    const insertCandidate = (dist: number, idx: number): void => {
      if (!(dist < upper)) return;
      if (
        bestD.length === k &&
        (dist > bestD[k - 1]! || (dist === bestD[k - 1]! && idx >= bestI[k - 1]!))
      ) {
        return;
      }
      let pos = bestD.length;
      while (
        pos > 0 &&
        (dist < bestD[pos - 1]! || (dist === bestD[pos - 1]! && idx < bestI[pos - 1]!))
      ) {
        pos--;
      }
      bestD.splice(pos, 0, dist);
      bestI.splice(pos, 0, idx);
      if (bestD.length > k) {
        bestD.pop();
        bestI.pop();
      }
    };

    const currentCutoff = (): number => (bestD.length < k ? upper : Math.min(upper, bestD[k - 1]!));

    const search = (node: KDNode): void => {
      const boxDist = minDistPointBox(pt, node.min, node.max, p);
      if (boxDist > currentCutoff()) return;
      if (node.isLeaf) {
        for (const idx of node.indices) {
          insertCandidate(minkowskiDist(pt, this.data[idx]!, p), idx);
        }
        return;
      }
      const goLeftFirst = pt[node.axis]! <= node.split;
      const first = goLeftFirst ? node.left : node.right;
      const second = goLeftFirst ? node.right : node.left;
      search(first);
      const secDist = minDistPointBox(pt, second.min, second.max, p);
      if (secDist <= currentCutoff()) search(second);
    };

    search(this.root);
    while (bestD.length < k) {
      bestD.push(Infinity);
      bestI.push(this.n);
    }
    return { distances: bestD, indices: bestI };
  }

  /**
   * Finds all points within Minkowski `p`-distance `r` of point(s) `x`.
   *
   * @param x - Single point `number[]` or batch `number[][]`.
   * @param r - Non-negative search radius.
   * @param p - Minkowski norm order (`1 <= p <= Infinity`, default `2`).
   * @returns Sorted index list (single point) or array of sorted index lists (batch).
   */
  public query_ball_point(x: readonly number[], r: number, p?: number): number[];
  public query_ball_point(x: readonly (readonly number[])[], r: number, p?: number): number[][];
  public query_ball_point(
    x: readonly number[] | readonly (readonly number[])[],
    r: number,
    p = 2
  ): number[] | number[][] {
    validateP(p, 'KDTree.query_ball_point');
    if (typeof r !== 'number' || Number.isNaN(r) || r < 0) {
      throw new RangeError('KDTree.query_ball_point: r must be non-negative');
    }
    if (!Array.isArray(x)) {
      throw new TypeError('KDTree.query_ball_point: x must be a point or array of points');
    }
    if (isNestedPointArray(x)) {
      return x.map((pt) => this.queryBallSingle(pt, r, p));
    }
    return this.queryBallSingle(x, r, p);
  }

  private queryBallSingle(pt: readonly number[], r: number, p: number): number[] {
    if (this.n === 0 || this.root === null) return [];
    if (pt.length !== this.m) {
      throw new RangeError(
        `KDTree.query_ball_point: expected point of length ${this.m}, got ${pt.length}`
      );
    }
    const found: number[] = [];
    const visit = (node: KDNode): void => {
      if (minDistPointBox(pt, node.min, node.max, p) > r) return;
      if (node.isLeaf) {
        for (const idx of node.indices) {
          if (minkowskiDist(pt, this.data[idx]!, p) <= r) found.push(idx);
        }
        return;
      }
      visit(node.left);
      visit(node.right);
    };
    visit(this.root);
    found.sort((a, b) => a - b);
    return found;
  }

  /**
   * Finds all pairs of points `(i, j)` between `this` and `other` within
   * Minkowski `p`-distance `r`.
   *
   * @param other - Another {@link KDTree} of matching dimensionality.
   * @param r - Non-negative search radius.
   * @param p - Minkowski norm order (`1 <= p <= Infinity`, default `2`).
   * @returns Array of length `this.n`; entry `i` holds sorted indices in `other`.
   */
  public query_ball_tree(other: KDTree, r: number, p = 2): number[][] {
    validateP(p, 'KDTree.query_ball_tree');
    if (typeof r !== 'number' || Number.isNaN(r) || r < 0) {
      throw new RangeError('KDTree.query_ball_tree: r must be non-negative');
    }
    if (this.n > 0 && other.n > 0 && this.m !== other.m) {
      throw new RangeError(`KDTree.query_ball_tree: dimension mismatch (${this.m} vs ${other.m})`);
    }
    const out: number[][] = Array.from({ length: this.n }, () => []);
    if (this.root === null || other.root === null) return out;

    const collectAll = (node: KDNode, dest: number[]): void => {
      if (node.isLeaf) {
        for (const idx of node.indices) dest.push(idx);
      } else {
        collectAll(node.left, dest);
        collectAll(node.right, dest);
      }
    };

    const traverse = (a: KDNode, b: KDNode): void => {
      const { minDist, maxDist } = minMaxDistBoxes(a.min, a.max, b.min, b.max, p);
      if (minDist > r) return;
      if (maxDist <= r) {
        const aIds: number[] = [];
        const bIds: number[] = [];
        collectAll(a, aIds);
        collectAll(b, bIds);
        for (const i of aIds) {
          for (const j of bIds) out[i]!.push(j);
        }
        return;
      }
      if (a.isLeaf && b.isLeaf) {
        for (const i of a.indices) {
          const pi = this.data[i]!;
          for (const j of b.indices) {
            if (minkowskiDist(pi, other.data[j]!, p) <= r) out[i]!.push(j);
          }
        }
        return;
      }
      if (!a.isLeaf && (b.isLeaf || a.count >= b.count)) {
        traverse(a.left, b);
        traverse(a.right, b);
      } else if (!b.isLeaf) {
        traverse(a, b.left);
        traverse(a, b.right);
      }
    };

    traverse(this.root, other.root);
    for (const row of out) row.sort((a, b) => a - b);
    return out;
  }

  /**
   * Finds all unordered pairs `(i, j)` with `i < j` whose Minkowski `p`-distance
   * is at most `r`, sorted lexicographically.
   *
   * @param r - Non-negative distance threshold.
   * @param p - Minkowski norm order (`1 <= p <= Infinity`, default `2`).
   * @returns Sorted array of `[i, j]` index pairs (`i < j`).
   */
  public query_pairs(r: number, p = 2): [number, number][] {
    validateP(p, 'KDTree.query_pairs');
    if (typeof r !== 'number' || Number.isNaN(r) || r < 0) {
      throw new RangeError('KDTree.query_pairs: r must be non-negative');
    }
    const pairs: [number, number][] = [];
    if (this.root === null || this.n < 2) return pairs;

    const traverseSame = (node: KDNode): void => {
      if (node.isLeaf) {
        const ids = node.indices;
        for (let a = 0; a < ids.length; a++) {
          const ia = ids[a]!;
          const pa = this.data[ia]!;
          for (let b = a + 1; b < ids.length; b++) {
            const ib = ids[b]!;
            if (minkowskiDist(pa, this.data[ib]!, p) <= r) {
              pairs.push(ia < ib ? [ia, ib] : [ib, ia]);
            }
          }
        }
        return;
      }
      traverseSame(node.left);
      traverseSame(node.right);
      traverseDiff(node.left, node.right);
    };

    const traverseDiff = (a: KDNode, b: KDNode): void => {
      const { minDist } = minMaxDistBoxes(a.min, a.max, b.min, b.max, p);
      if (minDist > r) return;
      if (a.isLeaf && b.isLeaf) {
        for (const ia of a.indices) {
          const pa = this.data[ia]!;
          for (const ib of b.indices) {
            if (minkowskiDist(pa, this.data[ib]!, p) <= r) {
              pairs.push(ia < ib ? [ia, ib] : [ib, ia]);
            }
          }
        }
        return;
      }
      if (!a.isLeaf && (b.isLeaf || a.count >= b.count)) {
        traverseDiff(a.left, b);
        traverseDiff(a.right, b);
      } else if (!b.isLeaf) {
        traverseDiff(a, b.left);
        traverseDiff(a, b.right);
      }
    };

    traverseSame(this.root);
    pairs.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
    return pairs;
  }

  /**
   * Counts pairs `(i, j)` with `i` in `this` and `j` in `other` whose distance
   * is `<= r`. Supports scalar `r` or an array of radii with optional
   * `cumulative = false` (matching `scipy.spatial.KDTree.count_neighbors`).
   *
   * @param other - Another {@link KDTree} of matching dimensionality.
   * @param r - Radius or array of non-negative radii.
   * @param p - Minkowski norm order (`1 <= p <= Infinity`, default `2`).
   * @param cumulative - When `true` (default), returns cumulative counts; otherwise differences.
   * @returns Pair count (scalar `r`) or array of pair counts (array `r`).
   */
  public count_neighbors(other: KDTree, r: number, p?: number, cumulative?: boolean): number;
  public count_neighbors(
    other: KDTree,
    r: readonly number[],
    p?: number,
    cumulative?: boolean
  ): number[];
  public count_neighbors(
    other: KDTree,
    r: number | readonly number[],
    p = 2,
    cumulative = true
  ): number | number[] {
    validateP(p, 'KDTree.count_neighbors');
    if (this.n > 0 && other.n > 0 && this.m !== other.m) {
      throw new RangeError(`KDTree.count_neighbors: dimension mismatch (${this.m} vs ${other.m})`);
    }
    const isScalar = typeof r === 'number';
    const radii = isScalar ? [r] : Array.from(r);
    for (const rv of radii) {
      if (typeof rv !== 'number' || Number.isNaN(rv) || rv < 0) {
        throw new RangeError('KDTree.count_neighbors: every radius must be non-negative');
      }
    }
    const counts = new Array<number>(radii.length).fill(0);
    if (this.root === null || other.root === null || radii.length === 0) {
      return isScalar ? 0 : counts;
    }

    const maxR = Math.max(...radii);
    const traverse = (a: KDNode, b: KDNode): void => {
      const { minDist, maxDist } = minMaxDistBoxes(a.min, a.max, b.min, b.max, p);
      if (minDist > maxR) return;
      if (maxDist <= maxR) {
        let allResolved = true;
        for (let k = 0; k < radii.length; k++) {
          const rk = radii[k]!;
          if (minDist <= rk && maxDist > rk) {
            allResolved = false;
            break;
          }
        }
        if (allResolved) {
          const prod = nodeCount(a) * nodeCount(b);
          for (let k = 0; k < radii.length; k++) {
            if (maxDist <= radii[k]!) counts[k]! += prod;
          }
          return;
        }
      }
      if (a.isLeaf && b.isLeaf) {
        for (const i of a.indices) {
          const pi = this.data[i]!;
          for (const j of b.indices) {
            const d = minkowskiDist(pi, other.data[j]!, p);
            for (let k = 0; k < radii.length; k++) {
              if (d <= radii[k]!) counts[k]! += 1;
            }
          }
        }
        return;
      }
      if (!a.isLeaf && (b.isLeaf || a.count >= b.count)) {
        traverse(a.left, b);
        traverse(a.right, b);
      } else if (!b.isLeaf) {
        traverse(a, b.left);
        traverse(a, b.right);
      }
    };

    traverse(this.root, other.root);
    if (isScalar) return counts[0]!;
    if (!cumulative) {
      const diff = new Array<number>(counts.length);
      diff[0] = counts[0]!;
      for (let k = 1; k < counts.length; k++) diff[k] = counts[k]! - counts[k - 1]!;
      return diff;
    }
    return counts;
  }

  /**
   * Computes a sparse distance matrix between `this` and `other`, keeping all
   * pairs `(i, j)` with Minkowski `p`-distance `<= maxDistance`.
   *
   * @param other - Target {@link KDTree}.
   * @param maxDistance - Non-negative distance cutoff.
   * @param p - Minkowski norm order (`1 <= p <= Infinity`, default `2`).
   * @returns Sparse distance matrix object with `shape`, `entries`, and `toDense()`.
   */
  public sparse_distance_matrix(other: KDTree, maxDistance: number, p = 2): SparseDistanceMatrix {
    validateP(p, 'KDTree.sparse_distance_matrix');
    if (typeof maxDistance !== 'number' || Number.isNaN(maxDistance) || maxDistance < 0) {
      throw new RangeError('KDTree.sparse_distance_matrix: maxDistance must be non-negative');
    }
    if (this.n > 0 && other.n > 0 && this.m !== other.m) {
      throw new RangeError(
        `KDTree.sparse_distance_matrix: dimension mismatch (${this.m} vs ${other.m})`
      );
    }

    const entries: [number, number, number][] = [];
    if (this.root !== null && other.root !== null) {
      const traverse = (a: KDNode, b: KDNode): void => {
        const { minDist } = minMaxDistBoxes(a.min, a.max, b.min, b.max, p);
        if (minDist > maxDistance) return;
        if (a.isLeaf && b.isLeaf) {
          for (const i of a.indices) {
            const pi = this.data[i]!;
            for (const j of b.indices) {
              const d = minkowskiDist(pi, other.data[j]!, p);
              if (d <= maxDistance) entries.push([i, j, d]);
            }
          }
          return;
        }
        if (!a.isLeaf && (b.isLeaf || a.count >= b.count)) {
          traverse(a.left, b);
          traverse(a.right, b);
        } else if (!b.isLeaf) {
          traverse(a, b.left);
          traverse(a, b.right);
        }
      };
      traverse(this.root, other.root);
      entries.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
    }

    const rows = this.n;
    const cols = other.n;
    return {
      shape: [rows, cols],
      entries,
      toDense(): number[][] {
        const mat: number[][] = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
        for (const [r, c, d] of entries) mat[r]![c] = d;
        return mat;
      },
    };
  }
}

/**
 * Alias of {@link KDTree} mirroring `scipy.spatial.cKDTree`.
 */
export class cKDTree extends KDTree {}
