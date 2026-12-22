import {
  isValidY,
  numObsY,
  pdist,
  squareform,
  type DistanceMetric,
  type PairwiseDistanceOptions,
} from './distance-metrics.js';
import {
  assertFiniteMatrix,
  assertSpatialFiniteVector,
  condensedIndex,
  isArrayLike1D,
  validateSpatialMatrix,
  validateNumericVector,
  type DistanceVector,
} from './validation.js';

/** Agglomerative linkage method supported by {@link linkage}. */
export type LinkageMethod =
  'single' | 'complete' | 'average' | 'weighted' | 'centroid' | 'median' | 'ward';

/** Optional settings for {@link linkage}. */
export interface LinkageOptions extends PairwiseDistanceOptions {
  /** If `true`, reorder linkage leaves via {@link optimalLeafOrdering} (default `false`). */
  optimalOrdering?: boolean;
}

/**
 * Union-find (disjoint-set) data structure with path halving and union by size.
 *
 * Matches `scipy.cluster.hierarchy.DisjointSet`.
 */
export class DisjointSet<T> implements Iterable<T> {
  private readonly parent = new Map<T, T>();
  private readonly sizes = new Map<T, number>();
  private subsetCount = 0;

  /**
   * Creates a disjoint-set structure, optionally populated with initial singleton elements.
   *
   * @param elements - Optional iterable of initial elements
   */
  constructor(elements?: Iterable<T>) {
    if (elements !== undefined) {
      for (const x of elements) {
        this.add(x);
      }
    }
  }

  /** Total number of elements stored in the structure. */
  get size(): number {
    return this.parent.size;
  }

  /** Current number of disjoint subsets. */
  get nSubsets(): number {
    return this.subsetCount;
  }

  /**
   * Checks whether `x` is present in the disjoint-set structure.
   *
   * @param x - Element to query
   * @returns `true` if `x` has been added
   */
  has(x: T): boolean {
    return this.parent.has(x);
  }

  /**
   * Adds `x` as a new singleton subset if not already present.
   *
   * @param x - Element to insert
   */
  add(x: T): void {
    if (this.parent.has(x)) return;
    this.parent.set(x, x);
    this.sizes.set(x, 1);
    this.subsetCount += 1;
  }

  /**
   * Finds the canonical root representative for element `x` (with path halving).
   *
   * @param x - Element to locate
   * @returns Canonical representative of `x`'s subset
   */
  find(x: T): T {
    if (!this.parent.has(x)) {
      throw new RangeError('DisjointSet: element not found');
    }
    let cur = x;
    while (true) {
      const p = this.parent.get(cur);
      if (p === undefined || p === cur) return cur;
      const gp = this.parent.get(p);
      if (gp !== undefined && gp !== p) {
        this.parent.set(cur, gp);
      }
      cur = p;
    }
  }

  /**
   * Merges the subsets containing `x` and `y`.
   *
   * @param x - First element
   * @param y - Second element
   * @returns `true` if `x` and `y` belonged to different subsets and were merged, `false` otherwise
   */
  merge(x: T, y: T): boolean {
    const rx = this.find(x);
    const ry = this.find(y);
    if (rx === ry) return false;
    const sx = this.sizes.get(rx) ?? 1;
    const sy = this.sizes.get(ry) ?? 1;
    if (sx < sy) {
      this.parent.set(rx, ry);
      this.sizes.set(ry, sx + sy);
    } else {
      this.parent.set(ry, rx);
      this.sizes.set(rx, sx + sy);
    }
    this.subsetCount -= 1;
    return true;
  }

  /**
   * Tests whether `x` and `y` belong to the same subset.
   *
   * @param x - First element
   * @param y - Second element
   * @returns `true` if `x` and `y` are in the same subset
   */
  connected(x: T, y: T): boolean {
    return this.find(x) === this.find(y);
  }

  /**
   * Returns the size of the subset containing `x`.
   *
   * @param x - Element whose subset size is requested
   * @returns Cardinality of `x`'s subset
   */
  subsetSize(x: T): number {
    const r = this.find(x);
    return this.sizes.get(r) ?? 1;
  }

  /**
   * Returns all elements in the subset containing `x`.
   *
   * @param x - Element whose equivalence class is requested
   * @returns `Set<T>` of elements in `x`'s subset
   */
  subset(x: T): Set<T> {
    const root = this.find(x);
    const out = new Set<T>();
    for (const el of this.parent.keys()) {
      if (this.find(el) === root) out.add(el);
    }
    return out;
  }

  /**
   * Returns all disjoint subsets as an array of `Set<T>`.
   *
   * @returns Array of disjoint subsets
   */
  subsets(): Set<T>[] {
    const groups = new Map<T, Set<T>>();
    for (const el of this.parent.keys()) {
      const root = this.find(el);
      let g = groups.get(root);
      if (g === undefined) {
        g = new Set<T>();
        groups.set(root, g);
      }
      g.add(el);
    }
    return [...groups.values()];
  }

  /**
   * Iterates over all stored elements in insertion order.
   *
   * @returns Iterator over all elements
   */
  [Symbol.iterator](): IterableIterator<T> {
    return this.parent.keys();
  }
}

/**
 * Binary tree node representing a cluster in a hierarchical clustering dendrogram.
 *
 * Matches `scipy.cluster.hierarchy.ClusterNode`.
 */
export class ClusterNode {
  /** Cluster identifier (`0..n-1` for leaves, `n..2n-2` for merged clusters). */
  readonly id: number;
  /** Left child node, or `null` for a leaf. */
  readonly left: ClusterNode | null;
  /** Right child node, or `null` for a leaf. */
  readonly right: ClusterNode | null;
  /** Distance between the left and right child clusters (`0` for leaves). */
  readonly dist: number;
  /** Number of original leaf observations contained in this cluster. */
  readonly count: number;

  /**
   * Constructs a cluster tree node.
   *
   * @param id - Non-negative integer node identifier
   * @param left - Left child node (`null` for leaf)
   * @param right - Right child node (`null` for leaf)
   * @param dist - Merge distance (must be non-negative, default `0`)
   * @param count - Leaf observation count for singleton nodes (default `1`)
   */
  constructor(
    id: number,
    left: ClusterNode | null = null,
    right: ClusterNode | null = null,
    dist = 0,
    count = 1
  ) {
    if ((left === null) !== (right === null)) {
      throw new RangeError('ClusterNode: only full binary trees are supported');
    }
    if (dist < 0 || Number.isNaN(dist)) {
      throw new RangeError('ClusterNode: dist must be non-negative');
    }
    this.id = id;
    this.left = left;
    this.right = right;
    this.dist = dist;
    this.count = left !== null && right !== null ? left.count + right.count : count;
  }

  /**
   * Returns this node's integer cluster identifier.
   *
   * @returns Cluster ID
   */
  getId(): number {
    return this.id;
  }

  /**
   * Returns the number of leaf observations beneath this node.
   *
   * @returns Leaf count
   */
  getCount(): number {
    return this.count;
  }

  /**
   * Returns the left child node, or `null` if this node is a leaf.
   *
   * @returns Left child or `null`
   */
  getLeft(): ClusterNode | null {
    return this.left;
  }

  /**
   * Returns the right child node, or `null` if this node is a leaf.
   *
   * @returns Right child or `null`
   */
  getRight(): ClusterNode | null {
    return this.right;
  }

  /**
   * Returns `true` if this node is a leaf (has no children).
   *
   * @returns Whether the node is a leaf
   */
  isLeaf(): boolean {
    return this.left === null;
  }

  /**
   * Performs a left-to-right pre-order traversal of all leaf nodes beneath this node,
   * applying `func` to each leaf (defaults to returning each leaf's `id`).
   *
   * Matches `scipy.cluster.hierarchy.ClusterNode.pre_order`.
   *
   * @param func - Optional projection invoked on each leaf node
   * @returns Array of projected leaf values in pre-order
   */
  preOrder(): number[];
  preOrder<R>(func: (node: ClusterNode) => R): R[];
  preOrder<R>(func?: (node: ClusterNode) => R): (number | R)[] {
    const out: (number | R)[] = [];
    const stack: ClusterNode[] = [this];
    while (stack.length > 0) {
      const node = stack.pop();
      if (node === undefined) break;
      if (node.left === null || node.right === null) {
        out.push(func ? func(node) : node.id);
      } else {
        stack.push(node.right);
        stack.push(node.left);
      }
    }
    return out;
  }
}

/**
 * Validates whether `Z` is a valid `(n - 1) × 4` hierarchical linkage matrix.
 *
 * Matches `scipy.cluster.hierarchy.is_valid_linkage(Z, warning=False, throw=False, name=None)`.
 *
 * @param Z - Candidate linkage matrix
 * @param throwOnInvalid - If `true`, throw an error when invalid instead of returning `false`
 * @param name - Optional matrix name for error messages
 * @returns `true` if `Z` is a valid linkage matrix
 */
export function isValidLinkage(Z: unknown, throwOnInvalid = false, name?: string | null): boolean {
  const label = name ? `'${name}' ` : '';
  try {
    if (!Array.isArray(Z)) {
      throw new RangeError(`Linkage matrix ${label}must be two-dimensional.`);
    }
    const m = Z.length;
    if (m === 0) {
      throw new RangeError('Linkage must be computed on at least two observations.');
    }
    const nObs = m + 1;
    const seen = new Set<number>();
    for (let i = 0; i < m; i++) {
      const raw: unknown = Z[i];
      if (!isArrayLike1D(raw)) {
        throw new RangeError(`Linkage matrix ${label}must be two-dimensional.`);
      }
      if (raw.length !== 4) {
        throw new RangeError(`Linkage matrix ${label}must have 4 columns.`);
      }
      const c0 = raw[0];
      const c1 = raw[1];
      const dist = raw[2];
      const cnt = raw[3];
      if (
        typeof c0 !== 'number' ||
        typeof c1 !== 'number' ||
        typeof dist !== 'number' ||
        typeof cnt !== 'number'
      ) {
        throw new TypeError(`Linkage matrix ${label}must contain numbers.`);
      }
      if (c0 < 0 || c1 < 0) {
        throw new RangeError(`Linkage ${label}contains negative indices.`);
      }
      if (dist < 0) {
        throw new RangeError(`Linkage ${label}contains negative distances.`);
      }
      if (cnt < 0) {
        throw new RangeError(`Linkage ${label}contains negative counts.`);
      }
      if (cnt > nObs) {
        throw new RangeError(`Linkage ${label}contains excessive observations in a cluster.`);
      }
      if (Math.max(c0, c1) >= nObs + i) {
        throw new RangeError(`Linkage ${label}uses non-singleton cluster before it is formed.`);
      }
      seen.add(c0);
      seen.add(c1);
    }
    if (seen.size < 2 * m) {
      throw new RangeError(`Linkage ${label}uses the same cluster more than once.`);
    }
  } catch (err) {
    if (throwOnInvalid) throw err;
    return false;
  }
  return true;
}

/**
 * Validates whether `R` is a valid `(n - 1) × 4` inconsistency matrix.
 *
 * Matches `scipy.cluster.hierarchy.is_valid_im(R, warning=False, throw=False, name=None)`.
 *
 * @param R - Candidate inconsistency matrix
 * @param throwOnInvalid - If `true`, throw an error when invalid instead of returning `false`
 * @param name - Optional matrix name for error messages
 * @returns `true` if `R` is a valid inconsistency matrix
 */
export function isValidIm(R: unknown, throwOnInvalid = false, name?: string | null): boolean {
  const label = name ? `'${name}' ` : '';
  try {
    if (!Array.isArray(R)) {
      throw new RangeError(`Inconsistency matrix ${label}must be two-dimensional.`);
    }
    const m = R.length;
    if (m < 1) {
      throw new RangeError(`Inconsistency matrix ${label}must have at least one row.`);
    }
    for (let i = 0; i < m; i++) {
      const raw: unknown = R[i];
      if (!isArrayLike1D(raw)) {
        throw new RangeError(`Inconsistency matrix ${label}must be two-dimensional.`);
      }
      if (raw.length !== 4) {
        throw new RangeError(`Inconsistency matrix ${label}must have 4 columns.`);
      }
      const r0 = raw[0];
      const r1 = raw[1];
      const r2 = raw[2];
      const r3 = raw[3];
      if (
        typeof r0 !== 'number' ||
        typeof r1 !== 'number' ||
        typeof r2 !== 'number' ||
        typeof r3 !== 'number'
      ) {
        throw new TypeError(`Inconsistency matrix ${label}must contain numbers.`);
      }
      if (r0 < 0) {
        throw new RangeError(`Inconsistency matrix ${label}contains negative link height means.`);
      }
      if (r1 < 0) {
        throw new RangeError(
          `Inconsistency matrix ${label}contains negative link height standard deviations.`
        );
      }
      if (r2 < 0) {
        throw new RangeError(`Inconsistency matrix ${label}contains negative link counts.`);
      }
    }
  } catch (err) {
    if (throwOnInvalid) throw err;
    return false;
  }
  return true;
}

/**
 * Returns the number of original observations represented by a linkage matrix `Z`.
 *
 * Matches `scipy.cluster.hierarchy.num_obs_linkage(Z)`.
 *
 * @param Z - Valid `(n - 1) × 4` linkage matrix
 * @returns Number of original observations `n`
 */
export function numObsLinkage(Z: readonly (readonly number[])[]): number {
  isValidLinkage(Z, true, 'Z');
  return Z.length + 1;
}

/**
 * Returns `true` if the linkage matrix `Z` has monotonically non-decreasing merge heights.
 *
 * Matches `scipy.cluster.hierarchy.is_monotonic(Z)`.
 *
 * @param Z - Valid `(n - 1) × 4` linkage matrix
 * @returns `true` if `Z[i][2] <= Z[i + 1][2]` for all `i`
 */
export function isMonotonic(Z: readonly (readonly number[])[]): boolean {
  isValidLinkage(Z, true, 'Z');
  for (let i = 0; i < Z.length - 1; i++) {
    if (Z[i][2] > Z[i + 1][2]) return false;
  }
  return true;
}

/**
 * Checks whether linkage matrix `Z` and condensed distance vector `Y` correspond to the
 * same number of original observations.
 *
 * Matches `scipy.cluster.hierarchy.correspond(Z, Y)`.
 *
 * @param Z - Valid linkage matrix
 * @param Y - Valid condensed distance vector
 * @returns `true` if `numObsLinkage(Z) === numObsY(Y)`
 */
export function correspond(Z: readonly (readonly number[])[], Y: DistanceVector): boolean {
  isValidLinkage(Z, true, 'Z');
  isValidY(Y, true, 'Y');
  return numObsY(Y) === numObsLinkage(Z);
}

/**
 * Converts a linkage matrix `Z` into an easy-to-traverse {@link ClusterNode} binary tree.
 *
 * Matches `scipy.cluster.hierarchy.to_tree(Z, rd=False)`.
 *
 * @param Z - Valid `(n - 1) × 4` linkage matrix
 * @param rd - If `true`, return `[root, nodeList]` where `nodeList[id]` is the node with that ID
 * @returns Root `ClusterNode` when `rd` is `false`, or `[root, nodeList]` when `rd` is `true`
 */
export function toTree(Z: readonly (readonly number[])[], rd?: false): ClusterNode;
export function toTree(Z: readonly (readonly number[])[], rd: true): [ClusterNode, ClusterNode[]];
export function toTree(
  Z: readonly (readonly number[])[],
  rd?: boolean
): ClusterNode | [ClusterNode, ClusterNode[]];
export function toTree(
  Z: readonly (readonly number[])[],
  rd = false
): ClusterNode | [ClusterNode, ClusterNode[]] {
  isValidLinkage(Z, true, 'Z');
  const n = Z.length + 1;
  const nodes: ClusterNode[] = new Array<ClusterNode>(2 * n - 1);
  for (let i = 0; i < n; i++) {
    nodes[i] = new ClusterNode(i);
  }
  for (let i = 0; i < Z.length; i++) {
    const leftId = Math.floor(Z[i][0]);
    const rightId = Math.floor(Z[i][1]);
    const dist = Z[i][2];
    const left = nodes[leftId];
    const right = nodes[rightId];
    const node = new ClusterNode(n + i, left, right, dist);
    if (node.count !== Math.floor(Z[i][3])) {
      throw new RangeError('toTree: linkage matrix cluster count does not match subtree size');
    }
    nodes[n + i] = node;
  }
  const root = nodes[2 * n - 2];
  return rd ? [root, nodes] : root;
}

/**
 * Converts a SciPy 0-based 4-column linkage matrix into MATLAB's 1-based 3-column format.
 *
 * Matches `scipy.cluster.hierarchy.to_mlab_linkage(Z)`.
 *
 * @param Z - Valid SciPy linkage matrix (`(n - 1) × 4`), or empty array
 * @returns MATLAB linkage matrix (`(n - 1) × 3`) with 1-based indices
 */
export function toMlabLinkage(Z: readonly (readonly number[])[]): number[][] {
  if (!Array.isArray(Z)) {
    throw new TypeError('toMlabLinkage: Z must be a 2-D array');
  }
  if (Z.length === 0) return [];
  isValidLinkage(Z, true, 'Z');
  return Z.map((row) => [row[0] + 1, row[1] + 1, row[2]]);
}

/**
 * Converts a MATLAB 1-based 3-column linkage matrix into SciPy's 0-based 4-column format
 * (appending cluster leaf counts).
 *
 * Matches `scipy.cluster.hierarchy.from_mlab_linkage(Z)`.
 *
 * @param Z - MATLAB linkage matrix (`(n - 1) × 3`) with 1-based cluster indices, or empty array
 * @returns SciPy linkage matrix (`(n - 1) × 4`) with 0-based indices and observation counts
 */
export function fromMlabLinkage(Z: readonly (readonly number[])[]): number[][] {
  if (!Array.isArray(Z)) {
    throw new TypeError('fromMlabLinkage: Z must be a 2-D array');
  }
  if (Z.length === 0) return [];
  const rows = validateSpatialMatrix(Z, 'fromMlabLinkage', 'Z');
  const m = rows.length;
  if (rows[0].length !== 3) {
    throw new RangeError('fromMlabLinkage: MATLAB linkage matrix must have 3 columns');
  }
  const n = m + 1;
  let minIdx = Infinity;
  let maxIdx = -Infinity;
  for (let i = 0; i < m; i++) {
    const a = rows[i][0] - 1;
    const b = rows[i][1] - 1;
    if (a < minIdx) minIdx = a;
    if (b < minIdx) minIdx = b;
    if (a > maxIdx) maxIdx = a;
    if (b > maxIdx) maxIdx = b;
  }
  if (minIdx < 0 || maxIdx >= 2 * n - 1) {
    throw new RangeError('fromMlabLinkage: the format of the indices is not 1..2n-1');
  }
  const counts = new Array<number>(2 * n - 1).fill(1);
  const out = new Array<number[]>(m);
  for (let i = 0; i < m; i++) {
    const c0 = rows[i][0] - 1;
    const c1 = rows[i][1] - 1;
    if (c0 >= n + i || c1 >= n + i) {
      throw new RangeError('fromMlabLinkage: cluster referenced before being formed');
    }
    const sz = counts[Math.floor(c0)] + counts[Math.floor(c1)];
    counts[n + i] = sz;
    out[i] = [c0, c1, rows[i][2], sz];
  }
  return out;
}

/**
 * Reorders the left/right children in linkage matrix `Z` to minimize the sum of pairwise
 * distances between adjacent leaves (Bar-Joseph, Gifford & Jaakkola, 2001).
 *
 * Matches `scipy.cluster.hierarchy.optimal_leaf_ordering(Z, y, metric='euclidean')`.
 *
 * @param Z - Valid `(n - 1) × 4` linkage matrix
 * @param y - Condensed distance vector or 2-D observation matrix corresponding to `Z`
 * @param metric - Metric used when `y` is a 2-D observation matrix (default `'euclidean'`)
 * @param opts - Optional pairwise distance options when `y` is 2-D
 * @returns New `(n - 1) × 4` linkage matrix with optimal leaf ordering
 */
export function optimalLeafOrdering(
  Z: readonly (readonly number[])[],
  y: DistanceVector | readonly (readonly number[])[],
  metric: DistanceMetric = 'euclidean',
  opts: PairwiseDistanceOptions = {}
): number[][] {
  isValidLinkage(Z, true, 'Z');
  const n = Z.length + 1;
  const is2D = Array.isArray(y) && y.length > 0 && isArrayLike1D(y[0]);
  const condensed = is2D
    ? pdist(validateSpatialMatrix(y, 'optimalLeafOrdering', 'y'), metric, opts)
    : validateNumericVector(y, 'optimalLeafOrdering', 'y');
  isValidY(condensed, true, 'y');
  if (numObsY(condensed) !== n) {
    throw new RangeError(
      'optimalLeafOrdering: distance matrix and linkage matrix must have the same number of observations'
    );
  }
  assertSpatialFiniteVector(condensed, 'optimalLeafOrdering', 'y');
  const D = squareform(condensed, 'tomatrix', false);

  // Build leaf lists for every node 0..2n-2
  const leavesOf: number[][] = new Array<number[]>(2 * n - 1);
  for (let i = 0; i < n; i++) leavesOf[i] = [i];
  for (let row = 0; row < Z.length; row++) {
    const l = Math.floor(Z[row][0]);
    const r = Math.floor(Z[row][1]);
    leavesOf[n + row] = [...leavesOf[l], ...leavesOf[r]];
  }

  // M[u][w] stores optimal cost of the subtree whose leaves span u..w (u on left edge, w on right edge).
  // Because each pair (u, w) with u != w belongs to a unique LCA node v, one n×n table holds every
  // internal node's DP values!
  const M: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  // splitMid[u][w] stores the chosen boundary pair (m, k) or swap flag for backtracking.
  const midLeft: Int32Array[] = Array.from({ length: n }, () => new Int32Array(n).fill(-1));
  const midRight: Int32Array[] = Array.from({ length: n }, () => new Int32Array(n).fill(-1));
  const swapped: Uint8Array[] = Array.from({ length: n }, () => new Uint8Array(n));

  for (let row = 0; row < Z.length; row++) {
    const leftId = Math.floor(Z[row][0]);
    const rightId = Math.floor(Z[row][1]);
    const L = leavesOf[leftId];
    const R = leavesOf[rightId];

    // Precompute best connection across the boundary in O(|L| * |R| * (|L| + |R|))
    // For orientation (L on left, R on right): u in L, w in R
    //   cost(u, w) = min_{m in L, k in R} M[u][m] + D[m][k] + M[k][w]
    //   (where m = u only if |L| == 1, else m in L opposite subchild of u; note M[u][m] is valid
    //    for all m in L on the opposite side of leftId's children, or m === u when |L| === 1!)
    const validPairsFor = (nodeId: number): Array<Map<number, number[]>> => {
      if (nodeId < n) {
        const map = new Map<number, number[]>();
        map.set(nodeId, [nodeId]);
        return [map];
      }
      const cA = Math.floor(Z[nodeId - n][0]);
      const cB = Math.floor(Z[nodeId - n][1]);
      const LA = leavesOf[cA];
      const LB = leavesOf[cB];
      const map = new Map<number, number[]>();
      for (const a of LA) map.set(a, LB);
      for (const b of LB) map.set(b, LA);
      return [map];
    };

    const leftPartners = validPairsFor(leftId)[0];
    const rightPartners = validPairsFor(rightId)[0];

    // tmp[uIdx][kIdx] = min_{m in leftPartners(u)} (M[u][m] + D[m][k])
    const bestMForUK = new Int32Array(L.length * R.length);
    const tmpCost = new Float64Array(L.length * R.length);
    for (let ui = 0; ui < L.length; ui++) {
      const u = L[ui];
      const mList = leftPartners.get(u) ?? [u];
      for (let ki = 0; ki < R.length; ki++) {
        const k = R[ki];
        let bestVal = Infinity;
        let bestM = mList[0];
        for (let mi = 0; mi < mList.length; mi++) {
          const m = mList[mi];
          const val = M[u][m] + D[m][k];
          if (val < bestVal) {
            bestVal = val;
            bestM = m;
          }
        }
        tmpCost[ui * R.length + ki] = bestVal;
        bestMForUK[ui * R.length + ki] = bestM;
      }
    }

    for (let ui = 0; ui < L.length; ui++) {
      const u = L[ui];
      for (let wi = 0; wi < R.length; wi++) {
        const w = R[wi];
        const kList = rightPartners.get(w) ?? [w];
        let bestVal = Infinity;
        let bestK = kList[0];
        let bestM = bestMForUK[ui * R.length];
        for (let kIdx = 0; kIdx < kList.length; kIdx++) {
          const k = kList[kIdx];
          const ki = R.indexOf(k);
          const val = tmpCost[ui * R.length + ki] + M[k][w];
          if (val < bestVal) {
            bestVal = val;
            bestK = k;
            bestM = bestMForUK[ui * R.length + ki];
          }
        }
        // (u, w) has L on left, R on right; symmetric (w, u) has R on left, L on right
        M[u][w] = bestVal;
        midLeft[u][w] = bestM;
        midRight[u][w] = bestK;
        swapped[u][w] = 0;

        M[w][u] = bestVal;
        midLeft[w][u] = bestK;
        midRight[w][u] = bestM;
        swapped[w][u] = 1;
      }
    }
  }

  // Pick global best (u*, w*) at root
  const rootRow = Z.length - 1;
  const rootLeft = leavesOf[Math.floor(Z[rootRow][0])];
  const rootRight = leavesOf[Math.floor(Z[rootRow][1])];
  let bestTotal = Infinity;
  let bestU = rootLeft[0];
  let bestW = rootRight[0];
  for (const u of rootLeft) {
    for (const w of rootRight) {
      if (M[u][w] < bestTotal) {
        bestTotal = M[u][w];
        bestU = u;
        bestW = w;
      }
    }
  }

  const out: number[][] = Z.map((r) => [r[0], r[1], r[2], r[3]]);

  const reconstruct = (nodeId: number, u: number, w: number): void => {
    if (nodeId < n) return;
    const row = nodeId - n;
    const isSwapped = swapped[u][w] === 1;
    const m = midLeft[u][w];
    const k = midRight[u][w];
    const origLeft = Math.floor(Z[row][0]);
    const origRight = Math.floor(Z[row][1]);
    if (isSwapped) {
      out[row][0] = origRight;
      out[row][1] = origLeft;
      reconstruct(origRight, u, m);
      reconstruct(origLeft, k, w);
    } else {
      out[row][0] = origLeft;
      out[row][1] = origRight;
      reconstruct(origLeft, u, m);
      reconstruct(origRight, k, w);
    }
  };

  reconstruct(2 * n - 2, bestU, bestW);
  return out;
}

/** Updates pairwise distance between newly merged cluster `(a, b)` and active cluster `x`. */
function lanceWilliamsUpdate(
  method: LinkageMethod,
  dAx: number,
  dBx: number,
  dAb: number,
  nA: number,
  nB: number,
  nX: number
): number {
  switch (method) {
    case 'single':
      return dAx < dBx ? dAx : dBx;
    case 'complete':
      return dAx > dBx ? dAx : dBx;
    case 'average':
      return (nA * dAx + nB * dBx) / (nA + nB);
    case 'weighted':
      return 0.5 * (dAx + dBx);
    case 'centroid': {
      const nAb = nA + nB;
      const v = (nA * dAx * dAx + nB * dBx * dBx) / nAb - ((nA * nB) / (nAb * nAb)) * dAb * dAb;
      return v <= 0 ? 0 : Math.sqrt(v);
    }
    case 'median': {
      const v = 0.5 * dAx * dAx + 0.5 * dBx * dBx - 0.25 * dAb * dAb;
      return v <= 0 ? 0 : Math.sqrt(v);
    }
    case 'ward': {
      const v = ((nA + nX) * dAx * dAx + (nB + nX) * dBx * dBx - nX * dAb * dAb) / (nA + nB + nX);
      return v <= 0 ? 0 : Math.sqrt(v);
    }
  }
}

/**
 * Performs hierarchical agglomerative clustering using the specified linkage method.
 *
 * Accepts either a condensed 1-D pairwise distance vector (from {@link pdist}) or a 2-D
 * observation matrix (`n × d`). Returns the `(n - 1) × 4` linkage matrix `Z`, where each row
 * `[c0, c1, dist, count]` records a cluster merge in SciPy format.
 *
 * Matches `scipy.cluster.hierarchy.linkage` and MATLAB `linkage`.
 *
 * @param y - Condensed distance vector (length `n*(n-1)/2`) or `n × d` observation matrix
 * @param method - Linkage criterion (default `'single'`)
 * @param metric - Pairwise metric used when `y` is a 2-D observation matrix (default `'euclidean'`)
 * @param opts - Optional metric options and `optimalOrdering` toggle
 * @returns `(n - 1) × 4` linkage matrix `Z`
 */
export function linkage(
  y: DistanceVector | readonly (readonly number[])[],
  method: LinkageMethod = 'single',
  metric: DistanceMetric = 'euclidean',
  opts: LinkageOptions = {}
): number[][] {
  const validMethods: readonly LinkageMethod[] = [
    'single',
    'complete',
    'average',
    'weighted',
    'centroid',
    'median',
    'ward',
  ];
  if (!validMethods.includes(method)) {
    throw new RangeError(`linkage: unknown linkage method '${String(method)}'`);
  }

  const is2D = Array.isArray(y) && y.length > 0 && isArrayLike1D(y[0]);
  let condensed: number[];
  if (is2D) {
    const X = validateSpatialMatrix(y, 'linkage', 'y');
    if (X.length < 2) {
      throw new RangeError('linkage: observation matrix must have at least 2 rows');
    }
    assertFiniteMatrix(X, 'linkage', 'y');
    if (
      (method === 'centroid' || method === 'median' || method === 'ward') &&
      (typeof metric !== 'string' || metric.toLowerCase() !== 'euclidean')
    ) {
      throw new RangeError(
        `linkage: method '${method}' requires the Euclidean metric for observation matrices`
      );
    }
    condensed = pdist(X, metric, opts);
  } else {
    condensed = validateNumericVector(y, 'linkage', 'y');
    isValidY(condensed, true, 'y');
  }

  const n = numObsY(condensed);
  assertSpatialFiniteVector(condensed, 'linkage', 'y');

  // Mutable working condensed distances over slot indices 0..n-1.
  // Slot `slot` currently holds cluster `clusterId[slot]` of size `clusterSize[slot]`.
  const D = Float64Array.from(condensed);
  const active = new Uint8Array(n).fill(1);
  const clusterId = Int32Array.from({ length: n }, (_, i) => i);
  const clusterSize = Int32Array.from({ length: n }, () => 1);

  // Per-slot cached nearest active neighbor for fast O(n^2) updates
  const nnSlot = new Int32Array(n).fill(-1);
  const nnDist = new Float64Array(n).fill(Infinity);

  const recomputeNearest = (s: number): void => {
    let bestJ = -1;
    let bestD = Infinity;
    for (let j = 0; j < n; j++) {
      if (j === s || active[j] === 0) continue;
      const d = D[condensedIndex(s, j, n)];
      if (d < bestD || (d === bestD && bestJ !== -1 && clusterId[j] < clusterId[bestJ])) {
        bestD = d;
        bestJ = j;
      }
    }
    nnSlot[s] = bestJ;
    nnDist[s] = bestD;
  };

  for (let i = 0; i < n; i++) recomputeNearest(i);

  const Z: number[][] = new Array<number[]>(n - 1);

  for (let step = 0; step < n - 1; step++) {
    // Pick global minimum distance active pair (deterministic tie-break by smaller cluster IDs)
    let bestA = -1;
    let bestB = -1;
    let bestD = Infinity;
    let bestId0 = Infinity;
    let bestId1 = Infinity;

    for (let i = 0; i < n; i++) {
      if (active[i] === 0) continue;
      const d = nnDist[i];
      const j = nnSlot[i];
      if (j < 0 || active[j] === 0) continue;
      const id0 = clusterId[i] < clusterId[j] ? clusterId[i] : clusterId[j];
      const id1 = clusterId[i] < clusterId[j] ? clusterId[j] : clusterId[i];
      if (d < bestD || (d === bestD && (id0 < bestId0 || (id0 === bestId0 && id1 < bestId1)))) {
        bestD = d;
        bestId0 = id0;
        bestId1 = id1;
        bestA = i < j ? i : j;
        bestB = i < j ? j : i;
      }
    }

    const nA = clusterSize[bestA];
    const nB = clusterSize[bestB];
    const newId = n + step;
    const newSize = nA + nB;
    Z[step] = [bestId0, bestId1, bestD, newSize];

    // Merge into slot bestA and deactivate slot bestB
    active[bestB] = 0;
    clusterId[bestA] = newId;
    clusterSize[bestA] = newSize;

    for (let x = 0; x < n; x++) {
      if (active[x] === 0 || x === bestA) continue;
      const dAx = D[condensedIndex(bestA, x, n)];
      const dBx = D[condensedIndex(bestB, x, n)];
      const dNew = lanceWilliamsUpdate(method, dAx, dBx, bestD, nA, nB, clusterSize[x]);
      D[condensedIndex(bestA, x, n)] = dNew;
    }

    // Refresh nearest neighbor cache for bestA and any slot whose neighbor was bestA/bestB or improved
    recomputeNearest(bestA);
    for (let x = 0; x < n; x++) {
      if (active[x] === 0 || x === bestA) continue;
      const dNew = D[condensedIndex(bestA, x, n)];
      if (nnSlot[x] === bestA || nnSlot[x] === bestB) {
        recomputeNearest(x);
      } else if (
        dNew < nnDist[x] ||
        (dNew === nnDist[x] && clusterId[bestA] < clusterId[nnSlot[x]])
      ) {
        nnDist[x] = dNew;
        nnSlot[x] = bestA;
      }
    }
  }

  return opts.optimalOrdering ? optimalLeafOrdering(Z, condensed) : Z;
}

/**
 * Performs single-linkage (nearest-point) hierarchical clustering.
 *
 * Matches `scipy.cluster.hierarchy.single(y)`.
 *
 * @param y - Condensed distance vector or 2-D observation matrix
 * @returns `(n - 1) × 4` linkage matrix
 */
export function single(y: DistanceVector | readonly (readonly number[])[]): number[][] {
  return linkage(y, 'single');
}

/**
 * Performs complete-linkage (farthest-point) hierarchical clustering.
 *
 * Matches `scipy.cluster.hierarchy.complete(y)`.
 *
 * @param y - Condensed distance vector or 2-D observation matrix
 * @returns `(n - 1) × 4` linkage matrix
 */
export function complete(y: DistanceVector | readonly (readonly number[])[]): number[][] {
  return linkage(y, 'complete');
}

/**
 * Performs average-linkage (UPGMA) hierarchical clustering.
 *
 * Matches `scipy.cluster.hierarchy.average(y)`.
 *
 * @param y - Condensed distance vector or 2-D observation matrix
 * @returns `(n - 1) × 4` linkage matrix
 */
export function average(y: DistanceVector | readonly (readonly number[])[]): number[][] {
  return linkage(y, 'average');
}

/**
 * Performs weighted-linkage (WPGMA) hierarchical clustering.
 *
 * Matches `scipy.cluster.hierarchy.weighted(y)`.
 *
 * @param y - Condensed distance vector or 2-D observation matrix
 * @returns `(n - 1) × 4` linkage matrix
 */
export function weighted(y: DistanceVector | readonly (readonly number[])[]): number[][] {
  return linkage(y, 'weighted');
}

/**
 * Performs centroid-linkage (UPGMC) hierarchical clustering.
 *
 * Matches `scipy.cluster.hierarchy.centroid(y)`. Named `centroidLinkage` to avoid colliding
 * with polygon `centroid` in `@danielsimonjr/mathts-geometry`.
 *
 * @param y - Condensed Euclidean distance vector or 2-D observation matrix
 * @returns `(n - 1) × 4` linkage matrix
 */
export function centroidLinkage(y: DistanceVector | readonly (readonly number[])[]): number[][] {
  return linkage(y, 'centroid');
}

/**
 * Performs median-linkage (WPGMC) hierarchical clustering.
 *
 * Matches `scipy.cluster.hierarchy.median(y)`. Named `medianLinkage` to avoid colliding
 * with statistical `median`.
 *
 * @param y - Condensed Euclidean distance vector or 2-D observation matrix
 * @returns `(n - 1) × 4` linkage matrix
 */
export function medianLinkage(y: DistanceVector | readonly (readonly number[])[]): number[][] {
  return linkage(y, 'median');
}

/**
 * Performs Ward variance-minimizing hierarchical clustering.
 *
 * Matches `scipy.cluster.hierarchy.ward(y)`.
 *
 * @param y - Condensed Euclidean distance vector or 2-D observation matrix
 * @returns `(n - 1) × 4` linkage matrix
 */
export function ward(y: DistanceVector | readonly (readonly number[])[]): number[][] {
  return linkage(y, 'ward');
}
