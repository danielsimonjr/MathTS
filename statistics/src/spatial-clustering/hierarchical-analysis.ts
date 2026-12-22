import {
  isValidY,
  numObsY,
  pdist,
  type DistanceMetric,
  type PairwiseDistanceOptions,
} from './distance-metrics.js';
import {
  isValidIm,
  isValidLinkage,
  linkage,
  toTree,
  type ClusterNode,
  type LinkageMethod,
} from './hierarchical-linkage.js';
import {
  condensedIndex,
  isArrayLike1D,
  validateSpatialMatrix,
  validateNumericVector,
  type DistanceVector,
} from './validation.js';

/** Cluster formation criterion for {@link fcluster} and {@link fclusterdata}. */
export type FClusterCriterion =
  'inconsistent' | 'distance' | 'maxclust' | 'monocrit' | 'maxclust_monocrit';

/** Options for {@link fcluster}. */
export interface FClusterOptions {
  /** Criterion used to form flat clusters (default `'inconsistent'`). */
  criterion?: FClusterCriterion;
  /** Maximum depth for inconsistency calculation (default `2`). */
  depth?: number;
  /** Precomputed inconsistency matrix `(n - 1) × 4`. */
  R?: readonly (readonly number[])[];
  /** Custom monotonic statistic vector of length `n - 1` for `'monocrit'` / `'maxclust_monocrit'`. */
  monocrit?: readonly number[];
}

/** Options for {@link fclusterdata}. */
export interface FClusterDataOptions extends PairwiseDistanceOptions {
  /** Criterion used to form flat clusters (default `'inconsistent'`). */
  criterion?: FClusterCriterion;
  /** Pairwise distance metric (default `'euclidean'`). */
  metric?: DistanceMetric;
  /** Maximum depth for inconsistency calculation (default `2`). */
  depth?: number;
  /** Hierarchical linkage method (default `'single'`). */
  method?: LinkageMethod;
  /** Precomputed inconsistency matrix. */
  R?: readonly (readonly number[])[];
}

/** Options for MATLAB-compatible {@link clusterdata}. */
export interface ClusterDataOptions extends PairwiseDistanceOptions {
  /** Maximum number of clusters (uses `'maxclust'` criterion). */
  maxclust?: number;
  /** Threshold cutoff for `'inconsistent'` or `'distance'` criterion. */
  cutoff?: number;
  /** Criterion used with `cutoff` (`'inconsistent'` default, or `'distance'`). */
  criterion?: 'inconsistent' | 'distance';
  /** Depth for `'inconsistent'` criterion (default `2`). */
  depth?: number;
  /** Pairwise distance metric (default `'euclidean'`). */
  distance?: DistanceMetric;
  /** Hierarchical linkage method (default `'single'`). */
  linkage?: LinkageMethod;
}

/** Result of {@link cophenet} when original condensed distances `Y` are provided. */
export interface CophenetResult {
  /** Cophenetic correlation coefficient between `Y` and cophenetic distances `d`. */
  c: number;
  /** Condensed cophenetic distance vector of length `n * (n - 1) / 2`. */
  d: number[];
}

/** Result of {@link leaders}: root cluster IDs and their corresponding flat cluster labels. */
export interface LeadersResult {
  /** Cluster node IDs (`0..2n-2`) that are the roots of each flat cluster. */
  L: number[];
  /** Flat cluster labels corresponding to each leader in `L`. */
  M: number[];
}

/** Options for {@link cutTree}. */
export interface CutTreeOptions {
  /** Target number(s) of clusters. Mutually exclusive with `height`. */
  nClusters?: number | readonly number[];
  /** Cut height(s) in the dendrogram. Mutually exclusive with `nClusters`. */
  height?: number | readonly number[];
}

/** Truncation mode for {@link dendrogram}. */
export type DendrogramTruncateMode = 'lastp' | 'level' | null;

/** Sort direction option for {@link dendrogram}. */
export type DendrogramSortOrder = boolean | 'ascending' | 'descending';

/** Options for {@link dendrogram} (data-only geometry and color computation). */
export interface DendrogramOptions {
  /** Truncation parameter `p` (default `30`). */
  p?: number;
  /** Truncation mode: `null` (no truncation), `'lastp'`, or `'level'`. */
  truncateMode?: DendrogramTruncateMode;
  /** Coloring threshold; defaults to `0.7 * max(Z[:, 2])`. */
  colorThreshold?: number | null;
  /** Whether to include leaf indices in `leaves` (default `true`). */
  getLeaves?: boolean;
  /** Optional custom labels for the `n` original observations. */
  labels?: readonly string[] | null;
  /** Sort children by observation count (`false`, `true`/`'ascending'`, `'descending'`). */
  countSort?: DendrogramSortOrder;
  /** Sort children by merge distance (`false`, `true`/`'ascending'`, `'descending'`). */
  distanceSort?: DendrogramSortOrder;
  /** Show `(count)` labels for truncated non-singleton clusters (default `true`). */
  showLeafCounts?: boolean;
  /** Omit leaf text labels when `true` (default `false`). */
  noLabels?: boolean;
  /** Custom leaf label formatter `(clusterId: number) => string`. */
  leafLabelFunc?: ((id: number) => string) | null;
  /** Custom link color formatter `(clusterId: number) => string`. */
  linkColorFunc?: ((id: number) => string) | null;
  /** Color for links at or above `colorThreshold` (default `'C0'`). */
  aboveThresholdColor?: string;
}

/** Geometry and label data returned by {@link dendrogram}. */
export interface DendrogramResult {
  /** Independent-axis (horizontal) coordinates `[x0, x1, x2, x3]` for each U-shaped link. */
  icoord: number[][];
  /** Dependent-axis (vertical) heights `[y0, y1, y2, y3]` for each U-shaped link. */
  dcoord: number[][];
  /** Leaf labels ordered from left to right. */
  ivl: string[];
  /** Leaf node IDs ordered from left to right (`null` when `getLeaves` is `false`). */
  leaves: number[] | null;
  /** Color string assigned to each link in `icoord` / `dcoord`. */
  colorList: string[];
  /** Color string assigned to each leaf in left-to-right order. */
  leavesColorList: string[];
}

const DEFAULT_LINK_COLORS: readonly string[] = [
  'C1',
  'C2',
  'C3',
  'C4',
  'C5',
  'C6',
  'C7',
  'C8',
  'C9',
];

/**
 * Calculates inconsistency statistics on each non-singleton link in a linkage matrix `Z`.
 *
 * Each row `i` of the returned `(n - 1) × 4` matrix holds `[mean, std, count, inconsistency]`
 * computed over all non-singleton links within depth `d` below cluster `n + i` (using
 * unbiased sample standard deviation `ddof = 1`, with `std = 0` and `inconsistency = 0` when
 * `count <= 1`).
 *
 * Matches `scipy.cluster.hierarchy.inconsistent(Z, d=2)` and MATLAB `inconsistent`.
 *
 * @param Z - Valid `(n - 1) × 4` linkage matrix
 * @param d - Depth of subtree to include (integer `>= 1`, default `2`)
 * @returns `(n - 1) × 4` inconsistency matrix `R`
 */
export function inconsistent(Z: readonly (readonly number[])[], d = 2): number[][] {
  isValidLinkage(Z, true, 'Z');
  if (!Number.isInteger(d) || d < 1) {
    throw new RangeError('inconsistent: depth d must be a positive integer');
  }
  const m = Z.length;
  const n = m + 1;
  const R = new Array<number[]>(m);

  for (let i = 0; i < m; i++) {
    const heights: number[] = [];
    const stack: Array<[number, number]> = [[n + i, 0]];
    while (stack.length > 0) {
      const top = stack.pop();
      if (top === undefined) break;
      const [nodeId, level] = top;
      if (nodeId < n || level >= d) continue;
      const rowIdx = nodeId - n;
      heights.push(Z[rowIdx][2]);
      if (level + 1 < d) {
        const left = Math.floor(Z[rowIdx][0]);
        const right = Math.floor(Z[rowIdx][1]);
        if (left >= n) stack.push([left, level + 1]);
        if (right >= n) stack.push([right, level + 1]);
      }
    }
    const count = heights.length;
    let sum = 0;
    for (let k = 0; k < count; k++) sum += heights[k];
    const mean = sum / count;
    let std = 0;
    if (count > 1) {
      let sq = 0;
      for (let k = 0; k < count; k++) {
        const diff = heights[k] - mean;
        sq += diff * diff;
      }
      std = Math.sqrt(sq / (count - 1));
    }
    const incons = std > 0 ? (Z[i][2] - mean) / std : 0;
    R[i] = [mean, std, count, incons];
  }
  return R;
}

/**
 * Returns the maximum merge distance in each non-singleton cluster's subtree.
 *
 * Matches `scipy.cluster.hierarchy.maxdists(Z)`.
 *
 * @param Z - Valid `(n - 1) × 4` linkage matrix
 * @returns Length `n - 1` array where entry `i` is the max distance in cluster `n + i`
 */
export function maxdists(Z: readonly (readonly number[])[]): number[] {
  isValidLinkage(Z, true, 'Z');
  const m = Z.length;
  const n = m + 1;
  const md = new Array<number>(m);
  for (let i = 0; i < m; i++) {
    const left = Math.floor(Z[i][0]);
    const right = Math.floor(Z[i][1]);
    let best = Z[i][2];
    if (left >= n && md[left - n] > best) best = md[left - n];
    if (right >= n && md[right - n] > best) best = md[right - n];
    md[i] = best;
  }
  return md;
}

/**
 * Returns the maximum value of column `i` of inconsistency matrix `R` over each cluster's
 * non-singleton subtree in `Z`.
 *
 * Matches `scipy.cluster.hierarchy.maxRstat(Z, R, i)`.
 *
 * @param Z - Valid `(n - 1) × 4` linkage matrix
 * @param R - Valid `(n - 1) × 4` inconsistency matrix
 * @param i - Column index (`0`, `1`, `2`, or `3`)
 * @returns Length `n - 1` array of subtree maxima
 */
export function maxRstat(
  Z: readonly (readonly number[])[],
  R: readonly (readonly number[])[],
  i: number
): number[] {
  isValidLinkage(Z, true, 'Z');
  isValidIm(R, true, 'R');
  if (typeof i !== 'number' || !Number.isInteger(i)) {
    throw new TypeError('maxRstat: column index i must be an integer');
  }
  if (i < 0 || i > 3) {
    throw new RangeError('maxRstat: i must be an integer between 0 and 3 inclusive');
  }
  if (Z.length !== R.length) {
    throw new RangeError(
      'maxRstat: linkage matrix Z and inconsistency matrix R must have same rows'
    );
  }
  const m = Z.length;
  const n = m + 1;
  const mr = new Array<number>(m);
  for (let k = 0; k < m; k++) {
    const left = Math.floor(Z[k][0]);
    const right = Math.floor(Z[k][1]);
    let best = R[k][i];
    if (left >= n && mr[left - n] > best) best = mr[left - n];
    if (right >= n && mr[right - n] > best) best = mr[right - n];
    mr[k] = best;
  }
  return mr;
}

/**
 * Returns the maximum inconsistency coefficient (column 3 of `R`) in each cluster's subtree.
 *
 * Matches `scipy.cluster.hierarchy.maxinconsts(Z, R)`.
 *
 * @param Z - Valid `(n - 1) × 4` linkage matrix
 * @param R - Valid `(n - 1) × 4` inconsistency matrix
 * @returns Length `n - 1` array of subtree maximum inconsistency coefficients
 */
export function maxinconsts(
  Z: readonly (readonly number[])[],
  R: readonly (readonly number[])[]
): number[] {
  return maxRstat(Z, R, 3);
}

/**
 * Computes cophenetic distances for a hierarchical clustering `Z`, and optionally the
 * cophenetic correlation coefficient against the original condensed distance vector `Y`.
 *
 * Matches `scipy.cluster.hierarchy.cophenet(Z, Y=None)` and MATLAB `cophenet`.
 *
 * @param Z - Valid `(n - 1) × 4` linkage matrix
 * @param Y - Optional original condensed distance vector of length `n * (n - 1) / 2`
 * @returns Condensed cophenetic distance vector when `Y` is omitted, or `{ c, d }` when `Y` is given
 */
export function cophenet(Z: readonly (readonly number[])[]): number[];
export function cophenet(Z: readonly (readonly number[])[], Y: DistanceVector): CophenetResult;
export function cophenet(
  Z: readonly (readonly number[])[],
  Y?: DistanceVector
): number[] | CophenetResult;
export function cophenet(
  Z: readonly (readonly number[])[],
  Y?: DistanceVector
): number[] | CophenetResult {
  isValidLinkage(Z, true, 'Z');
  const m = Z.length;
  const n = m + 1;
  const total = (n * (n - 1)) / 2;
  const zz = new Array<number>(total).fill(0);

  const members: number[][] = new Array<number[]>(2 * n - 1);
  for (let i = 0; i < n; i++) members[i] = [i];

  for (let row = 0; row < m; row++) {
    const leftId = Math.floor(Z[row][0]);
    const rightId = Math.floor(Z[row][1]);
    const dist = Z[row][2];
    const leftMembers = members[leftId];
    const rightMembers = members[rightId];
    for (let a = 0; a < leftMembers.length; a++) {
      const u = leftMembers[a];
      for (let b = 0; b < rightMembers.length; b++) {
        const v = rightMembers[b];
        zz[condensedIndex(u, v, n)] = dist;
      }
    }
    members[n + row] = [...leftMembers, ...rightMembers];
  }

  if (Y === undefined) {
    return zz;
  }

  const yVec = validateNumericVector(Y, 'cophenet', 'Y');
  isValidY(yVec, true, 'Y');
  if (numObsY(yVec) !== n) {
    throw new RangeError('cophenet: Y does not correspond to the same number of observations as Z');
  }
  let ySum = 0;
  let zSum = 0;
  for (let i = 0; i < total; i++) {
    ySum += yVec[i];
    zSum += zz[i];
  }
  const yMean = ySum / total;
  const zMean = zSum / total;
  let num = 0;
  let denY = 0;
  let denZ = 0;
  for (let i = 0; i < total; i++) {
    const dy = yVec[i] - yMean;
    const dz = zz[i] - zMean;
    num += dy * dz;
    denY += dy * dy;
    denZ += dz * dz;
  }
  const c = num / Math.sqrt(denY * denZ);
  return { c, d: zz };
}

/** Assigns 1-based flat cluster labels matching SciPy `_hierarchy.pyx` `cluster_monocrit` DFS order. */
function formFlatClusters(
  Z: readonly (readonly number[])[],
  mc: readonly number[],
  cutoff: number
): { labels: number[]; count: number } {
  const m = Z.length;
  const n = m + 1;
  const labels = new Array<number>(n).fill(0);
  let nextCluster = 1;

  const assignSubtree = (rootId: number, label: number): void => {
    const subStack: number[] = [rootId];
    while (subStack.length > 0) {
      const cur = subStack.pop();
      if (cur === undefined) break;
      if (cur < n) {
        labels[cur] = label;
      } else {
        const row = cur - n;
        subStack.push(Math.floor(Z[row][1]));
        subStack.push(Math.floor(Z[row][0]));
      }
    }
  };

  const visit = (nodeId: number): void => {
    const row = nodeId - n;
    if (mc[row] <= cutoff) {
      assignSubtree(nodeId, nextCluster++);
      return;
    }
    const left = Math.floor(Z[row][0]);
    const right = Math.floor(Z[row][1]);
    // SciPy visits non-leaf children before assigning singleton leaf children
    if (left >= n) visit(left);
    if (right >= n) visit(right);
    if (left < n) labels[left] = nextCluster++;
    if (right < n) labels[right] = nextCluster++;
  };

  visit(2 * n - 2);
  return { labels, count: nextCluster - 1 };
}

/** Forms at most `maxClust` flat clusters using monotonic statistic vector `mc` (exact SciPy algorithm). */
function formMaxClust(
  Z: readonly (readonly number[])[],
  mc: readonly number[],
  maxClust: number
): number[] {
  const m = Z.length;
  const n = m + 1;
  if (maxClust <= 1) {
    return new Array<number>(n).fill(1);
  }
  // Collect sorted unique thresholds from mc (plus -Infinity for n singleton clusters)
  const candidates = [-Infinity, ...mc].sort((a, b) => a - b);
  let bestLabels = new Array<number>(n).fill(1);
  for (let i = 0; i < candidates.length; i++) {
    if (i > 0 && candidates[i] === candidates[i - 1]) continue;
    const { labels, count } = formFlatClusters(Z, mc, candidates[i]);
    if (count <= maxClust) {
      bestLabels = labels;
      break;
    }
  }
  return bestLabels;
}

/**
 * Forms flat clusters from the hierarchical clustering defined by linkage matrix `Z`.
 *
 * Returns 1-based integer cluster assignments matching `scipy.cluster.hierarchy.fcluster`.
 *
 * @param Z - Valid `(n - 1) × 4` linkage matrix
 * @param t - Threshold scalar (`cutoff` for `'inconsistent'`/`'distance'`/`'monocrit'`, or max clusters for `'maxclust'`/`'maxclust_monocrit'`)
 * @param criterionOrOpts - Either a criterion string or an {@link FClusterOptions} object
 * @returns Length-`n` array of 1-based flat cluster labels
 */
export function fcluster(
  Z: readonly (readonly number[])[],
  t: number,
  criterionOrOpts: FClusterCriterion | FClusterOptions = {}
): number[] {
  isValidLinkage(Z, true, 'Z');
  if (typeof t !== 'number' || Number.isNaN(t)) {
    throw new TypeError('fcluster: threshold t must be a number');
  }
  const opts: FClusterOptions =
    typeof criterionOrOpts === 'string' ? { criterion: criterionOrOpts } : criterionOrOpts;
  const criterion: FClusterCriterion = opts.criterion ?? 'inconsistent';
  const depth = opts.depth ?? 2;

  switch (criterion) {
    case 'inconsistent': {
      const R = opts.R !== undefined ? opts.R : inconsistent(Z, depth);
      isValidIm(R, true, 'R');
      const mc = maxinconsts(Z, R);
      return formFlatClusters(Z, mc, t).labels;
    }
    case 'distance': {
      const mc = maxdists(Z);
      return formFlatClusters(Z, mc, t).labels;
    }
    case 'maxclust': {
      const mc = maxdists(Z);
      return formMaxClust(Z, mc, Math.floor(t));
    }
    case 'monocrit': {
      if (opts.monocrit === undefined) {
        throw new RangeError("fcluster: criterion 'monocrit' requires opts.monocrit");
      }
      const mc = validateNumericVector(opts.monocrit, 'fcluster', 'monocrit');
      if (mc.length !== Z.length) {
        throw new RangeError('fcluster: monocrit length must equal Z.length');
      }
      return formFlatClusters(Z, mc, t).labels;
    }
    case 'maxclust_monocrit': {
      if (opts.monocrit === undefined) {
        throw new RangeError("fcluster: criterion 'maxclust_monocrit' requires opts.monocrit");
      }
      const mc = validateNumericVector(opts.monocrit, 'fcluster', 'monocrit');
      if (mc.length !== Z.length) {
        throw new RangeError('fcluster: monocrit length must equal Z.length');
      }
      return formMaxClust(Z, mc, Math.floor(t));
    }
    default:
      throw new RangeError(`fcluster: invalid cluster formation criterion '${String(criterion)}'`);
  }
}

/**
 * Clusters observation matrix `X` directly into flat clusters using `pdist`, `linkage`, and `fcluster`.
 *
 * Matches `scipy.cluster.hierarchy.fclusterdata`.
 *
 * @param X - Observation matrix (`n × d`)
 * @param t - Clustering threshold or maximum cluster count
 * @param opts - Optional criterion, metric, depth, linkage method, and precomputed `R`
 * @returns Length-`n` array of 1-based flat cluster labels
 */
export function fclusterdata(
  X: readonly (readonly number[])[],
  t: number,
  opts: FClusterDataOptions = {}
): number[] {
  const rows = validateSpatialMatrix(X, 'fclusterdata', 'X');
  if (rows.length < 2) {
    throw new RangeError('fclusterdata: observation matrix X must have at least 2 rows');
  }
  const metric = opts.metric ?? 'euclidean';
  const method = opts.method ?? 'single';
  const criterion = opts.criterion ?? 'inconsistent';
  const depth = opts.depth ?? 2;
  const Y = pdist(rows, metric, opts);
  const Z = linkage(Y, method);
  const R =
    opts.R !== undefined
      ? opts.R
      : criterion === 'inconsistent'
        ? inconsistent(Z, depth)
        : undefined;
  return fcluster(Z, t, { criterion, depth, R });
}

/**
 * MATLAB-compatible all-in-one hierarchical clustering on observation matrix `X`.
 *
 * Matches MATLAB `clusterdata(X, cutoff)` and `clusterdata(X, opts)`:
 * - When a numeric `cutoff` is passed: values `>= 2` are interpreted as `'maxclust'`,
 *   and values in `(0, 2)` as `'inconsistent'` threshold (MATLAB convention).
 * - When an options object is passed: supports `maxclust`, `cutoff`, `criterion`, `depth`,
 *   `distance` (default `'euclidean'`), and `linkage` (default `'single'`).
 *
 * @param X - Observation matrix (`n × d`)
 * @param cutoffOrOpts - Numeric cutoff/maxclust value or {@link ClusterDataOptions}
 * @returns Length-`n` array of 1-based cluster labels
 */
export function clusterdata(
  X: readonly (readonly number[])[],
  cutoffOrOpts: number | ClusterDataOptions
): number[] {
  const rows = validateSpatialMatrix(X, 'clusterdata', 'X');
  if (rows.length < 2) {
    throw new RangeError('clusterdata: observation matrix X must have at least 2 rows');
  }
  if (typeof cutoffOrOpts === 'number') {
    if (!(cutoffOrOpts > 0) || !Number.isFinite(cutoffOrOpts)) {
      throw new RangeError('clusterdata: cutoff must be a finite positive number');
    }
    const Y = pdist(rows, 'euclidean');
    const Z = linkage(Y, 'single');
    if (cutoffOrOpts >= 2 && Number.isInteger(cutoffOrOpts)) {
      return fcluster(Z, cutoffOrOpts, { criterion: 'maxclust' });
    }
    return fcluster(Z, cutoffOrOpts, { criterion: 'inconsistent', depth: 2 });
  }
  const distance = cutoffOrOpts.distance ?? 'euclidean';
  const method = cutoffOrOpts.linkage ?? 'single';
  const depth = cutoffOrOpts.depth ?? 2;
  const Y = pdist(rows, distance, cutoffOrOpts);
  const Z = linkage(Y, method);
  if (cutoffOrOpts.maxclust !== undefined) {
    if (!Number.isInteger(cutoffOrOpts.maxclust) || cutoffOrOpts.maxclust < 1) {
      throw new RangeError('clusterdata: maxclust must be a positive integer');
    }
    return fcluster(Z, cutoffOrOpts.maxclust, { criterion: 'maxclust' });
  }
  if (cutoffOrOpts.cutoff !== undefined) {
    const criterion = cutoffOrOpts.criterion ?? 'inconsistent';
    return fcluster(Z, cutoffOrOpts.cutoff, { criterion, depth });
  }
  throw new RangeError('clusterdata: must specify either maxclust or cutoff');
}

/**
 * Returns the leaf observation IDs ordered from left to right in the dendrogram defined by `Z`.
 *
 * Matches `scipy.cluster.hierarchy.leaves_list(Z)`.
 *
 * @param Z - Valid `(n - 1) × 4` linkage matrix
 * @returns Array of `n` leaf indices in left-to-right dendrogram order
 */
export function leavesList(Z: readonly (readonly number[])[]): number[] {
  return toTree(Z).preOrder();
}

/**
 * Finds the root nodes (leaders) in linkage matrix `Z` for each flat cluster in assignment `T`.
 *
 * Matches `scipy.cluster.hierarchy.leaders(Z, T)`.
 *
 * @param Z - Valid `(n - 1) × 4` linkage matrix
 * @param T - Flat cluster assignment vector of length `n` (integer labels)
 * @returns `{ L, M }` where `L[k]` is the linkage node ID leading flat cluster `M[k]`
 */
export function leaders(
  Z: readonly (readonly number[])[],
  T: readonly number[] | Int32Array
): LeadersResult {
  isValidLinkage(Z, true, 'Z');
  if (!isArrayLike1D(T)) {
    throw new TypeError('leaders: T must be a 1-D integer array');
  }
  const m = Z.length;
  const n = m + 1;
  if (T.length !== n) {
    throw new RangeError(`leaders: mismatch len(T)=${T.length} != Z.length + 1 (${n})`);
  }
  const labels = new Int32Array(n);
  const uniqueLabels = new Set<number>();
  for (let i = 0; i < n; i++) {
    const val = T[i];
    if (typeof val !== 'number' || !Number.isInteger(val)) {
      throw new TypeError('leaders: T must contain integer cluster labels');
    }
    labels[i] = val;
    uniqueLabels.add(val);
  }

  // Bottom-up purity tagging: nodeTag[u] holds the common label if subtree u is pure, else NaN
  const nodeTag = new Float64Array(2 * n - 1);
  for (let i = 0; i < n; i++) nodeTag[i] = labels[i];

  const L: number[] = [];
  const M: number[] = [];
  const emittedLabels = new Set<number>();

  for (let row = 0; row < m; row++) {
    const left = Math.floor(Z[row][0]);
    const right = Math.floor(Z[row][1]);
    const lt = nodeTag[left];
    const rt = nodeTag[right];
    if (!Number.isNaN(lt) && !Number.isNaN(rt) && lt === rt) {
      nodeTag[n + row] = lt;
    } else {
      nodeTag[n + row] = NaN;
      if (!Number.isNaN(lt)) {
        if (emittedLabels.has(lt)) {
          throw new RangeError(
            `leaders: T is not a valid assignment vector for Z (node ${n + row})`
          );
        }
        emittedLabels.add(lt);
        L.push(left);
        M.push(lt);
      }
      if (!Number.isNaN(rt)) {
        if (emittedLabels.has(rt)) {
          throw new RangeError(
            `leaders: T is not a valid assignment vector for Z (node ${n + row})`
          );
        }
        emittedLabels.add(rt);
        L.push(right);
        M.push(rt);
      }
    }
  }

  const rootTag = nodeTag[2 * n - 2];
  if (!Number.isNaN(rootTag)) {
    L.push(2 * n - 2);
    M.push(rootTag);
  }

  if (L.length !== uniqueLabels.size) {
    throw new RangeError('leaders: T is not a valid assignment vector for linkage Z');
  }
  return { L, M };
}

/**
 * Determines whether two flat cluster assignments `T1` and `T2` are isomorphic (represent the
 * exact same partition up to a bijection of cluster labels).
 *
 * Matches `scipy.cluster.hierarchy.is_isomorphic(T1, T2)`. Named `isClusterIsomorphic` to
 * avoid colliding with graph isomorphism `isIsomorphic`.
 *
 * @param T1 - First 1-D cluster assignment array
 * @param T2 - Second 1-D cluster assignment array of the same length
 * @returns `true` if `T1` and `T2` define identical partitions
 */
export function isClusterIsomorphic(
  T1: readonly (number | string)[] | Int32Array | Float64Array,
  T2: readonly (number | string)[] | Int32Array | Float64Array
): boolean {
  if (!isArrayLike1D(T1) || !isArrayLike1D(T2)) {
    throw new TypeError('isClusterIsomorphic: T1 and T2 must be 1-D arrays');
  }
  if (T1.length !== T2.length) {
    throw new RangeError('isClusterIsomorphic: T1 and T2 must have the same number of elements');
  }
  const fwd = new Map<unknown, unknown>();
  const rev = new Map<unknown, unknown>();
  for (let i = 0; i < T1.length; i++) {
    const a = T1[i];
    const b = T2[i];
    if (fwd.has(a)) {
      if (fwd.get(a) !== b) return false;
    } else {
      if (rev.has(b)) return false;
      fwd.set(a, b);
      rev.set(b, a);
    }
  }
  return true;
}

/** Lower-bound binary search matching `numpy.searchsorted(arr, val, side='left')`. */
function searchSortedLeft(arr: readonly number[], val: number): number {
  let lo = 0;
  let hi = arr.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (arr[mid] < val) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/**
 * Cuts a hierarchical clustering tree `Z` at one or more specified cluster counts or heights,
 * returning an `n × k` matrix of 0-based cluster membership indices.
 *
 * Matches `scipy.cluster.hierarchy.cut_tree(Z, n_clusters=None, height=None)`.
 *
 * @param Z - Valid `(n - 1) × 4` linkage matrix
 * @param opts - Optional `{ nClusters }` or `{ height }` (mutually exclusive; omitting both returns all `n` cuts)
 * @returns `n × cols` matrix where column `j` gives 0-based cluster labels at the `j`-th cut
 */
export function cutTree(Z: readonly (readonly number[])[], opts: CutTreeOptions = {}): number[][] {
  isValidLinkage(Z, true, 'Z');
  if (opts.height !== undefined && opts.nClusters !== undefined) {
    throw new RangeError('cutTree: at least one of height or nClusters must be undefined');
  }
  const n = Z.length + 1;
  const [, allNodes] = toTree(Z, true);
  // Order internal nodes stably by merge distance ascending (matches SciPy _order_cluster_tree)
  const internalNodes: ClusterNode[] = allNodes
    .slice(n)
    .map((node, idx) => ({ node, idx }))
    .sort((a, b) => a.node.dist - b.node.dist || a.idx - b.idx)
    .map((x) => x.node);

  let colsIdx: number[];
  if (opts.height === undefined && opts.nClusters === undefined) {
    colsIdx = Array.from({ length: n }, (_, i) => i);
  } else if (opts.height !== undefined) {
    const heights = internalNodes.map((node) => node.dist);
    const reqHeights = typeof opts.height === 'number' ? [opts.height] : Array.from(opts.height);
    colsIdx = reqHeights.map((h) => searchSortedLeft(heights, h));
  } else {
    const nRange = Array.from({ length: n }, (_, i) => i);
    const reqClusters =
      typeof opts.nClusters === 'number' ? [opts.nClusters] : Array.from(opts.nClusters ?? []);
    colsIdx = reqClusters.map((c) => n - searchSortedLeft(nRange, c));
  }

  const nCols = colsIdx.length;
  const groups: number[][] = Array.from({ length: nCols }, () => new Array<number>(n).fill(0));
  let lastGroup = Array.from({ length: n }, (_, i) => i);

  for (let c = 0; c < nCols; c++) {
    if (colsIdx[c] === 0) groups[c] = lastGroup.slice();
  }

  for (let i = 0; i < internalNodes.length; i++) {
    const idx = internalNodes[i].preOrder();
    let minVal = Infinity;
    let maxVal = -Infinity;
    for (let k = 0; k < idx.length; k++) {
      const v = lastGroup[idx[k]];
      if (v < minVal) minVal = v;
      if (v > maxVal) maxVal = v;
    }
    const thisGroup = lastGroup.slice();
    for (let k = 0; k < idx.length; k++) {
      thisGroup[idx[k]] = minVal;
    }
    for (let k = 0; k < n; k++) {
      if (thisGroup[k] > maxVal) thisGroup[k] -= 1;
    }
    for (let c = 0; c < nCols; c++) {
      if (colsIdx[c] === i + 1) groups[c] = thisGroup.slice();
    }
    lastGroup = thisGroup;
  }

  // Transpose to n × nCols
  const out: number[][] = Array.from({ length: n }, (_, r) =>
    Array.from({ length: nCols }, (_, c) => groups[c][r])
  );
  return out;
}

/**
 * Computes dendrogram layout coordinates, leaf ordering, labels, and branch colors without
 * rendering a plot.
 *
 * Matches `scipy.cluster.hierarchy.dendrogram(Z, ..., no_plot=True)`.
 *
 * @param Z - Valid `(n - 1) × 4` linkage matrix
 * @param opts - Optional truncation, sorting, coloring, and labeling options
 * @returns A {@link DendrogramResult} containing `icoord`, `dcoord`, `ivl`, `leaves`, `colorList`, and `leavesColorList`
 */
export function dendrogram(
  Z: readonly (readonly number[])[],
  opts: DendrogramOptions = {}
): DendrogramResult {
  isValidLinkage(Z, true, 'Z');
  const m = Z.length;
  const n = m + 1;

  const p = opts.p ?? 30;
  const truncateMode: DendrogramTruncateMode = opts.truncateMode ?? null;
  const getLeaves = opts.getLeaves ?? true;
  const labels = opts.labels ?? null;
  const countSort: DendrogramSortOrder = opts.countSort ?? false;
  const distanceSort: DendrogramSortOrder = opts.distanceSort ?? false;
  const showLeafCounts = opts.showLeafCounts ?? true;
  const noLabels = opts.noLabels ?? false;
  const leafLabelFunc = opts.leafLabelFunc ?? null;
  const linkColorFunc = opts.linkColorFunc ?? null;
  const aboveThresholdColor = opts.aboveThresholdColor ?? 'C0';

  if (countSort && distanceSort) {
    throw new RangeError('dendrogram: cannot specify both countSort and distanceSort');
  }
  if (labels !== null && labels.length !== n) {
    throw new RangeError('dendrogram: labels length must equal number of observations');
  }

  let maxH = 0;
  for (let i = 0; i < m; i++) {
    if (Z[i][2] > maxH) maxH = Z[i][2];
  }
  const colorThreshold =
    opts.colorThreshold === undefined || opts.colorThreshold === null
      ? 0.7 * maxH
      : opts.colorThreshold;

  const icoordList: number[][] = [];
  const dcoordList: number[][] = [];
  const ivl: string[] = [];
  const lvs: number[] = [];
  const colorList: string[] = [];

  let currentColorIdx = 0;
  let currentlyBelowThreshold = false;

  const appendSingleton = (id: number): void => {
    if (getLeaves) lvs.push(id);
    if (noLabels) return;
    if (leafLabelFunc !== null) {
      ivl.push(leafLabelFunc(id));
    } else if (labels !== null) {
      ivl.push(String(labels[id]));
    } else {
      ivl.push(String(id));
    }
  };

  const appendNonSingleton = (id: number): void => {
    if (getLeaves) lvs.push(id);
    if (noLabels) return;
    if (leafLabelFunc !== null) {
      ivl.push(leafLabelFunc(id));
    } else if (showLeafCounts) {
      ivl.push(`(${Math.floor(Z[id - n][3])})`);
    } else {
      ivl.push('');
    }
  };

  const recurse = (
    i: number,
    iv: number,
    level: number
  ): { x: number; width: number; height: number; maxDist: number } => {
    if (truncateMode === 'lastp') {
      if (2 * n - p > i && i >= n) {
        appendNonSingleton(i);
        return { x: iv + 5, width: 10, height: 0, maxDist: Z[i - n][2] };
      }
      if (i < n) {
        appendSingleton(i);
        return { x: iv + 5, width: 10, height: 0, maxDist: 0 };
      }
    } else if (truncateMode === 'level') {
      if (i > n && level > p) {
        appendNonSingleton(i);
        return { x: iv + 5, width: 10, height: 0, maxDist: Z[i - n][2] };
      }
      if (i < n) {
        appendSingleton(i);
        return { x: iv + 5, width: 10, height: 0, maxDist: 0 };
      }
    }

    if (i < n) {
      appendSingleton(i);
      return { x: iv + 5, width: 10, height: 0, maxDist: 0 };
    }

    const aa = Math.floor(Z[i - n][0]);
    const ab = Math.floor(Z[i - n][1]);
    const na = aa >= n ? Z[aa - n][3] : 1;
    const da = aa >= n ? Z[aa - n][2] : 0;
    const nb = ab >= n ? Z[ab - n][3] : 1;
    const db = ab >= n ? Z[ab - n][2] : 0;

    let ua = aa;
    let ub = ab;
    if (countSort === 'ascending' || countSort === true) {
      if (na > nb) {
        ua = ab;
        ub = aa;
      }
    } else if (countSort === 'descending') {
      if (na <= nb) {
        ua = ab;
        ub = aa;
      }
    } else if (distanceSort === 'ascending' || distanceSort === true) {
      if (da > db) {
        ua = ab;
        ub = aa;
      }
    } else if (distanceSort === 'descending') {
      if (da <= db) {
        ua = ab;
        ub = aa;
      }
    }

    const leftRes = recurse(ua, iv, level + 1);
    const h = Z[i - n][2];
    let branchColor: string;
    if (h >= colorThreshold || colorThreshold <= 0) {
      branchColor = aboveThresholdColor;
      if (currentlyBelowThreshold) {
        currentColorIdx = (currentColorIdx + 1) % DEFAULT_LINK_COLORS.length;
      }
      currentlyBelowThreshold = false;
    } else {
      currentlyBelowThreshold = true;
      branchColor = DEFAULT_LINK_COLORS[currentColorIdx];
    }

    const rightRes = recurse(ub, iv + leftRes.width, level + 1);
    const maxDist = Math.max(leftRes.maxDist, rightRes.maxDist, h);

    icoordList.push([leftRes.x, leftRes.x, rightRes.x, rightRes.x]);
    dcoordList.push([leftRes.height, h, h, rightRes.height]);
    if (linkColorFunc !== null) {
      const customColor = linkColorFunc(i);
      if (typeof customColor !== 'string') {
        throw new TypeError('dendrogram: linkColorFunc must return a string');
      }
      colorList.push(customColor);
    } else {
      colorList.push(branchColor);
    }

    return {
      x: (leftRes.x + rightRes.x) / 2,
      width: leftRes.width + rightRes.width,
      height: h,
      maxDist,
    };
  };

  const rootRes = recurse(2 * n - 2, 0, 0);
  const numLeaves = Math.round(rootRes.width / 10);
  const leavesColorList = new Array<string>(numLeaves).fill(aboveThresholdColor);
  for (let idx = 0; idx < icoordList.length; idx++) {
    const ic = icoordList[idx];
    const dc = dcoordList[idx];
    const col = colorList[idx];
    if (dc[0] === 0) {
      const leafIdx = Math.round((ic[0] - 5) / 10);
      if (leafIdx >= 0 && leafIdx < numLeaves) leavesColorList[leafIdx] = col;
    }
    if (dc[3] === 0) {
      const leafIdx = Math.round((ic[3] - 5) / 10);
      if (leafIdx >= 0 && leafIdx < numLeaves) leavesColorList[leafIdx] = col;
    }
  }

  return {
    icoord: icoordList,
    dcoord: dcoordList,
    ivl,
    leaves: getLeaves ? lvs : null,
    colorList,
    leavesColorList,
  };
}
